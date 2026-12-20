/**
 * Assainissement du HTML des messages (courrier institutionnel).
 * Fonctions pures, utilisables côté serveur (à l'enregistrement) et côté
 * client (à l'affichage) : liste blanche de balises, aucun script, style
 * arbitraire, gestionnaire d'événement ni URL dangereuse.
 */

const BALISES_AUTORISEES = new Set([
  "p",
  "br",
  "div",
  "b",
  "strong",
  "i",
  "em",
  "u",
  "s",
  "ul",
  "ol",
  "li",
  "blockquote",
  "a",
  "span",
  "img",
]);

/** Balises dont le contenu est ignoré (pas seulement la balise). */
const BALISES_A_CONTENU_INTERDIT = new Set([
  "script",
  "style",
  "iframe",
  "object",
  "embed",
  "svg",
  "math",
  "template",
  "noscript",
  "textarea",
  "title",
  "head",
  "form",
  "select",
]);

const BALISES_VIDES = new Set(["br", "img"]);

const IMG_SRC_RE = /^\/api\/v1\/fichiers\/[A-Za-z0-9_-]+\/contenu(\?inline=1)?$/;
const COULEUR_RE = /(?:^|;)\s*color\s*:\s*(#[0-9a-f]{3}|#[0-9a-f]{6}|rgb\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*\))\s*(?:;|$)/i;
const ALIGNEMENT_RE = /(?:^|;)\s*text-align\s*:\s*(left|center|right|justify)\s*(?:;|$)/i;

function couleurPropre(v: string): string {
  if (v.startsWith("#")) return v.toLowerCase();
  const m = /rgb\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*\)/i.exec(v);
  if (!m) return "#111827";
  const n = (x: string) => Math.min(255, Number(x));
  return `rgb(${n(m[1])}, ${n(m[2])}, ${n(m[3])})`;
}

function echapperAttribut(v: string): string {
  return v
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function extraireAttribut(attrs: string, nom: string): string | null {
  const re = new RegExp(`(?:^|\\s)${nom}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s"'>]+))`, "i");
  const m = re.exec(attrs);
  if (!m) return null;
  return m[1] ?? m[2] ?? m[3] ?? "";
}

function decoderEntites(v: string): string {
  return v
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&");
}

function hrefSur(href: string): string | null {
  const v = decoderEntites(href).trim();
  if (!v || /[\u0000-\u001f\s]/.test(v)) return null;
  if (/^(https?:\/\/|mailto:|\/)/i.test(v)) return v;
  return null;
}

/** Assainit un fragment HTML selon la liste blanche du courrier. */
export function sanitizeHtml(input: string): string {
  if (!input) return "";
  let html = String(input).replace(/\u0000/g, "");
  if (html.length > 200_000) html = html.slice(0, 200_000);

  let out = "";
  const pile: string[] = [];
  let ignorer: string | null = null;
  let profondeurIgnore = 0;

  const re = /<!--[\s\S]*?-->|<\/?[a-zA-Z][^>]*>|<|[^<]+/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html)) !== null) {
    const token = m[0];
    if (token === "<") {
      if (!ignorer) out += "&lt;";
      continue;
    }
    if (!token.startsWith("<")) {
      if (!ignorer) out += token;
      continue;
    }
    if (token.startsWith("<!--")) continue;

    const fermante = token.startsWith("</");
    const interieur = token.slice(fermante ? 2 : 1, token.endsWith("/>") ? -2 : -1);
    const espace = interieur.search(/\s/);
    const nom = (espace === -1 ? interieur : interieur.slice(0, espace)).toLowerCase();
    const attrs = espace === -1 ? "" : interieur.slice(espace + 1);
    if (!/^[a-z][a-z0-9]*$/.test(nom)) continue;

    if (ignorer) {
      if (nom === ignorer) {
        if (fermante) profondeurIgnore -= 1;
        else if (!token.endsWith("/>")) profondeurIgnore += 1;
        if (profondeurIgnore <= 0) ignorer = null;
      }
      continue;
    }

    if (fermante) {
      const idx = pile.lastIndexOf(nom);
      if (idx === -1) continue;
      while (pile.length > idx) {
        const t = pile.pop();
        if (t) out += `</${t}>`;
      }
      continue;
    }

    if (BALISES_A_CONTENU_INTERDIT.has(nom)) {
      if (!token.endsWith("/>") && !BALISES_VIDES.has(nom)) {
        ignorer = nom;
        profondeurIgnore = 1;
      }
      continue;
    }
    if (!BALISES_AUTORISEES.has(nom)) continue;

    const autoFermante = token.endsWith("/>");
    if (nom === "br") {
      out += "<br>";
      continue;
    }
    if (nom === "img") {
      const src = extraireAttribut(attrs, "src");
      const alt = extraireAttribut(attrs, "alt") ?? "";
      if (src && IMG_SRC_RE.test(src.trim())) {
        out += `<img src="${echapperAttribut(src.trim())}" alt="${echapperAttribut(alt.slice(0, 200))}">`;
      }
      continue;
    }

    let attributs = "";
    if (nom === "a") {
      const href = extraireAttribut(attrs, "href");
      const sur = href ? hrefSur(href) : null;
      if (sur) {
        attributs = ` href="${echapperAttribut(sur)}" target="_blank" rel="noopener noreferrer"`;
      }
    } else if (nom === "span") {
      const style = extraireAttribut(attrs, "style");
      const c = style ? COULEUR_RE.exec(style) : null;
      if (c) attributs = ` style="color:${couleurPropre(c[1])}"`;
    } else if (nom === "p" || nom === "div") {
      const style = extraireAttribut(attrs, "style");
      const a = style ? ALIGNEMENT_RE.exec(style) : null;
      if (a) attributs = ` style="text-align:${a[1].toLowerCase()}"`;
    }

    if (BALISES_VIDES.has(nom)) continue;
    out += `<${nom}${attributs}>`;
    if (autoFermante) {
      out += `</${nom}>`;
    } else {
      pile.push(nom);
    }
  }

  while (pile.length > 0) {
    const t = pile.pop();
    if (t) out += `</${t}>`;
  }
  return out;
}

/** Retire les images du corps qui sont déjà présentées comme pièces jointes. */
export function retirerImagesJointes(html: string, ids: string[]): string {
  if (!html || ids.length === 0) return html;
  const ensemble = new Set(ids);
  return html.replace(/<img\b[^>]*>/gi, (balise) => {
    const m = /src="\/api\/v1\/fichiers\/([^"\/?]+)\/contenu/i.exec(balise);
    return m && ensemble.has(decodeURIComponent(m[1])) ? "" : balise;
  });
}

/** Texte brut d'un HTML : pour l'aperçu, la recherche et la longueur. */
export function htmlVersTexte(html: string): string {
  if (!html) return "";
  const avecEspaces = html
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<\/(p|div|li|tr|h[1-6]|blockquote)>/gi, " ")
    .replace(/<[^>]*>/g, "");
  return decoderEntites(avecEspaces).replace(/\s+/g, " ").trim();
}

/** Échappe un texte pour l'insérer dans du HTML. */
export function echapperHtml(texte: string): string {
  return String(texte ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Convertit un texte simple (messages anciens) en paragraphes HTML. */
export function texteVersHtml(texte: string): string {
  const t = String(texte ?? "").replace(/\r\n/g, "\n");
  if (!t.trim()) return "";
  const blocs = t.split(/\n{2,}/);
  return blocs
    .map((b) => `<p>${echapperHtml(b).replace(/\n/g, "<br>")}</p>`)
    .join("");
}
