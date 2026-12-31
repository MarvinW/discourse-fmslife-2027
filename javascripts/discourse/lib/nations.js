import { emojiUnescape } from "discourse/lib/text";

// Le drapeau d'une nation écrite en lettres : « FRA », « Guinée », « R.D. Congo ».
// Les images sont celles des émojis du forum, y compris ses drapeaux personnalisés.

// Codes à trois lettres de FM, et le code à deux lettres du drapeau
const CODES =
  "AFG:AF AIA:AI ALB:AL ALG:DZ AND:AD ANG:AO ARG:AR ARM:AM ARU:AW ASA:AS ATG:AG AUS:AU AUT:AT AZE:AZ BAH:BS BAN:BD BDI:BI BEL:BE BEN:BJ BER:BM BFA:BF BHR:BH BHU:BT BIH:BA BLR:BY BLZ:BZ BOL:BO BOT:BW BRA:BR BRB:BB BRU:BN BUL:BG CAM:KH CAN:CA CAY:KY CGO:CG CHA:TD CHI:CL CHN:CN CIV:CI CMR:CM COD:CD COK:CK COL:CO COM:KM CPV:CV CRC:CR CRO:HR CTA:CF CUB:CU CUW:CW CYP:CY CZE:CZ DEN:DK DJI:DJ DMA:DM DOM:DO ECU:EC EGY:EG EQG:GQ ERI:ER ESP:ES EST:EE ETH:ET FIJ:FJ FIN:FI FRA:FR FRO:FO GAB:GA GAM:GM GEO:GE GER:DE GHA:GH GIB:GI GLP:GP GNB:GW GRE:GR GRN:GD GUA:GT GUI:GN GUM:GU GUY:GY GYF:GF HAI:HT HKG:HK HON:HN HUN:HU IDN:ID INA:ID IND:IN IRL:IE IRN:IR IRQ:IQ ISL:IS ISR:IL ITA:IT JAM:JM JOR:JO JPN:JP KAZ:KZ KEN:KE KGZ:KG KOR:KR KOS:XK KSA:SA KUW:KW KVX:XK LAO:LA LBN:LB LBR:LR LBY:LY LCA:LC LES:LS LIB:LB LIE:LI LTU:LT LUX:LU LVA:LV MAC:MO MAD:MG MAR:MA MAS:MY MDA:MD MDV:MV MEX:MX MKD:MK MLI:ML MLT:MT MNE:ME MNG:MN MOZ:MZ MRI:MU MSR:MS MTN:MR MTQ:MQ MWI:MW MYA:MM NAM:NA NCA:NI NCL:NC NED:NL NEP:NP NGA:NG NIG:NE NOR:NO NZL:NZ OMA:OM PAK:PK PAN:PA PAR:PY PER:PE PHI:PH PLE:PS PNG:PG POL:PL POR:PT PRK:KP PUR:PR QAT:QA REU:RE ROU:RO RSA:ZA RUS:RU RWA:RW SAM:WS SDN:SD SEN:SN SEY:SC SGP:SG SIN:SG SKN:KN SLE:SL SLV:SV SMR:SM SOL:SB SOM:SO SRB:RS SRI:LK SSD:SS STP:ST SUI:CH SUR:SR SVK:SK SVN:SI SWE:SE SWZ:SZ SYR:SY TAH:PF TAN:TZ TCA:TC TGA:TO THA:TH TJK:TJ TKM:TM TLS:TL TOG:TG TPE:TW TRI:TT TUN:TN TUR:TR UAE:AE UGA:UG UKR:UA URU:UY USA:US UZB:UZ VAN:VU VEN:VE VGB:VG VIE:VN VIN:VC VIR:VI YEM:YE ZAM:ZM ZIM:ZW";

// Sans drapeau à deux lettres : l'émoji par son nom
const BRITANNIQUES = {
  eng: "england", angleterre: "england", england: "england",
  sco: "scotland", ecosse: "scotland", scotland: "scotland",
  wal: "wales", paysdegalles: "wales", wales: "wales",
  nir: "northern_ireland", irlandedunord: "northern_ireland", northernireland: "northern_ireland",
};

// Noms de FM qui ne sont pas ceux du navigateur
const NOMS = {
  rdcongo: "CD", rdducongo: "CD", republiquedemocratiqueducongo: "CD", drcongo: "CD", congo: "CG",
  republiquetcheque: "CZ", reptcheque: "CZ", republiqueirlande: "IE", republiquedirlande: "IE", repdirlande: "IE",
  republiquecentrafricaine: "CF", repcentrafricaine: "CF", macedoine: "MK", palestine: "PS", hongkong: "HK",
  chinetaipei: "TW", taipeichinois: "TW", bosnie: "BA", emirats: "AE", usa: "US", tahiti: "PF", turkey: "TR",
  saintmartin: "MF", timororiental: "TL", birmanie: "MM", swaziland: "SZ",
};

const simplifier = (texte) =>
  texte
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z]/g, "");

let nations;

// Le navigateur connaît déjà le nom des pays, en français et en anglais
function construire() {
  nations = new Map(CODES.split(" ").map((paire) => [paire.slice(0, 3).toLowerCase(), paire.slice(4)]));
  const lettres = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"];
  ["en", "fr"].forEach((langue) => {
    const noms = new Intl.DisplayNames(langue, { type: "region" });
    lettres.forEach((a) =>
      lettres.forEach((b) => {
        const nom = noms.of(a + b);
        if (nom !== a + b && !nations.has(simplifier(nom))) {
          nations.set(simplifier(nom), a + b);
        }
      })
    );
  });
  Object.entries(NOMS).forEach(([nom, code]) => nations.set(nom, code));
}

export default function drapeauDe(texte) {
  const nom = simplifier(texte ?? "");
  if (nom.length < 3) {
    return null;
  }
  if (!nations) {
    construire();
  }
  const emoji = Object.hasOwn(BRITANNIQUES, nom)
    ? `:${BRITANNIQUES[nom]}:`
    : [...(nations.get(nom) ?? "")].map((lettre) => String.fromCodePoint(0x1f1a5 + lettre.charCodeAt(0))).join("");
  const image = emoji && new DOMParser().parseFromString(emojiUnescape(emoji) ?? "", "text/html").querySelector("img.emoji");
  if (image) {
    image.title = texte;
    image.alt = texte;
  }
  return image || null;
}
