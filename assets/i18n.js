// UI strings. To add a language: add a code to LANGS and a block to each table below.
const LANGS = { zh: "中文", en: "English", es: "Español", fr: "Français" };

const UI = {
  zh: {
    siteName: "谁站出来了",
    lede: "亚裔遭受严重暴力袭击后，政治人物和公众人物说了什么、做了什么。同一套规则适用于每一个人，党派不进入任何公式。",
    tabAll: "混合排名", tabPolitician: "政治人物", tabPublic: "公众人物",
    showParty: "显示党派",
    colRank: "#", colName: "姓名", colRole: "身份", colW: "言辞", colP: "到场", colA: "行动", colD: "扣分", colTotal: "总分", colBand: "评级",
    exampleBanner: "示例数据（虚构）—— 仅用于演示评分规则",
    balanceTitle: "对称性自检",
    balanceDesc: "按党派分组的政治人物平均分，供任何人检查评分是否系统性偏向一方。",
    avg: "平均", records: "记录与来源", noRecords: "暂无已核实记录", source: "来源",
    methodTitle: "怎么评分",
    method: [
      "<b>名单</b>：政治人物按事发地和受害人住址的选区机械决定，不论党派。公众人物只要公开回应就会收录，但不会因沉默扣分。",
      "<b>言辞</b>只取最好的一条：泛泛哀悼 4 分，称其为犯罪 8 分，明确谴责施暴者并要求追责 14 分，再加具体诉求 20 分。",
      "<b>到场</b>：探望家属、出席守夜或到事发地，每次 8 分，上限 15。",
      "<b>行动</b>：正式程序、组织动员、资源投入各 15 分，可验证的结果 20 分，上限 50。只是承诺不计分。",
      "<b>职位越高，空话越不值钱</b>：对案件有直接权力的官员，言辞和到场只算一半，沉默扣 20 分。",
      "<b>扣分</b>：指责受害人或淡化事件 −30；散布不实信息 −15；只借机攻击对立党派、自己毫无行动 −10。",
      "<b>混合排名</b>：所有人都用同一个 100 分制，可以直接放在一起比较。",
    ],
    methodLink: "完整方法说明（英文）→",
    creditsTitle: "照片来源",
    footer: "所有数据和改动都在 GitHub 公开，欢迎提 Issue 补充来源或申诉。",
    band: { good: "尽责", some: "有所作为", token: "表面功夫", fail: "失职 / 有害", unchecked: "待核查" },
    tier: { A: "直接责任", B: "区域代表", C: "自愿回应", P: "公众人物" },
    party: { D: "民主党", R: "共和党", I: "无党派" },
  },
  en: {
    siteName: "Who Stood Up",
    lede: "After a serious violent attack on an Asian American, what did politicians and public figures say and do? One set of rules for everyone. Party is not part of any formula.",
    tabAll: "Combined ranking", tabPolitician: "Politicians", tabPublic: "Public figures",
    showParty: "Show party",
    colRank: "#", colName: "Name", colRole: "Role", colW: "Words", colP: "Showed up", colA: "Action", colD: "Deductions", colTotal: "Score", colBand: "Rating",
    exampleBanner: "Example data (fictional), only to demonstrate the scoring rules",
    balanceTitle: "Symmetry check",
    balanceDesc: "Average politician score by party, so anyone can check whether scoring leans toward one side.",
    avg: "avg", records: "Records and sources", noRecords: "No verified records yet", source: "Source",
    methodTitle: "How scoring works",
    method: [
      "<b>Who is listed</b>: politicians are set by the districts covering the attack site and the victim's home, whatever their party. Public figures are listed once they respond publicly, and are never penalized for silence.",
      "<b>Words</b>: only the best statement counts. General sympathy 4, calling it a crime 8, clearly condemning the attacker and demanding accountability 14, plus a concrete demand 20.",
      "<b>Showed up</b>: visiting the family, a vigil or the site, 8 each, up to 15.",
      "<b>Action</b>: a formal step, organizing, or committing resources 15 each; a verifiable outcome 20; up to 50. Promises alone score nothing.",
      "<b>More power, less credit for talk</b>: officials with direct authority over the case get half credit for words and showing up, and lose 20 for silence.",
      "<b>Deductions</b>: blaming the victim or downplaying −30; spreading false claims −15; only attacking the other party while doing nothing −10.",
      "<b>Combined ranking</b>: everyone is scored on the same 100-point scale, so they can be ranked together.",
    ],
    methodLink: "Full methodology →",
    creditsTitle: "Photo credits",
    footer: "All data and changes are public on GitHub. Open an issue to add a source or dispute a score.",
    band: { good: "Stood up", some: "Some action", token: "Token gesture", fail: "Failed / harmful", unchecked: "Not yet checked" },
    tier: { A: "Direct authority", B: "Local representative", C: "Voluntary", P: "Public figure" },
    party: { D: "Democrat", R: "Republican", I: "Independent" },
  },
  es: {
    siteName: "Quién Dio la Cara",
    lede: "Tras un ataque violento grave contra una persona asiático-estadounidense, ¿qué dijeron e hicieron los políticos y las figuras públicas? Las mismas reglas para todos. El partido no forma parte de ninguna fórmula.",
    tabAll: "Clasificación conjunta", tabPolitician: "Políticos", tabPublic: "Figuras públicas",
    showParty: "Mostrar partido",
    colRank: "#", colName: "Nombre", colRole: "Cargo", colW: "Palabras", colP: "Presencia", colA: "Acción", colD: "Deducciones", colTotal: "Puntuación", colBand: "Valoración",
    exampleBanner: "Datos de ejemplo (ficticios), solo para mostrar las reglas de puntuación",
    balanceTitle: "Control de simetría",
    balanceDesc: "Puntuación media de los políticos por partido, para que cualquiera compruebe si la puntuación favorece a un lado.",
    avg: "media", records: "Registros y fuentes", noRecords: "Aún no hay registros verificados", source: "Fuente",
    methodTitle: "Cómo se puntúa",
    method: [
      "<b>Quién aparece</b>: los políticos se determinan por los distritos del lugar del ataque y del domicilio de la víctima, sea cual sea su partido. Las figuras públicas aparecen cuando responden públicamente y nunca se penalizan por guardar silencio.",
      "<b>Palabras</b>: solo cuenta la mejor declaración. Condolencias generales 4, llamarlo delito 8, condenar claramente al agresor y exigir responsabilidades 14, más una exigencia concreta 20.",
      "<b>Presencia</b>: visitar a la familia, una vigilia o el lugar, 8 cada vez, hasta 15.",
      "<b>Acción</b>: un paso formal, organizar o aportar recursos, 15 cada uno; un resultado verificable 20; hasta 50. Las promesas por sí solas no suman.",
      "<b>Más poder, menos mérito por hablar</b>: los cargos con autoridad directa sobre el caso reciben la mitad por palabras y presencia, y pierden 20 si guardan silencio.",
      "<b>Deducciones</b>: culpar a la víctima o minimizar −30; difundir información falsa −15; solo atacar al otro partido sin hacer nada −10.",
      "<b>Clasificación conjunta</b>: todos se puntúan en la misma escala de 100, así que pueden compararse juntos.",
    ],
    methodLink: "Metodología completa (en inglés) →",
    creditsTitle: "Créditos de las fotos",
    footer: "Todos los datos y cambios son públicos en GitHub. Abre un issue para aportar una fuente o impugnar una puntuación.",
    band: { good: "Dio la cara", some: "Algo de acción", token: "Gesto simbólico", fail: "Ausente / dañino", unchecked: "Pendiente de revisión" },
    tier: { A: "Autoridad directa", B: "Representante local", C: "Voluntario", P: "Figura pública" },
    party: { D: "Demócrata", R: "Republicano", I: "Independiente" },
  },
  fr: {
    siteName: "Qui S'est Levé",
    lede: "Après une agression violente grave contre une personne américaine d'origine asiatique, qu'ont dit et fait les responsables politiques et les personnalités publiques ? Les mêmes règles pour tous. Le parti n'entre dans aucune formule.",
    tabAll: "Classement mixte", tabPolitician: "Responsables politiques", tabPublic: "Personnalités publiques",
    showParty: "Afficher le parti",
    colRank: "#", colName: "Nom", colRole: "Fonction", colW: "Paroles", colP: "Présence", colA: "Action", colD: "Pénalités", colTotal: "Score", colBand: "Évaluation",
    exampleBanner: "Données d'exemple (fictives), uniquement pour illustrer les règles de notation",
    balanceTitle: "Contrôle de symétrie",
    balanceDesc: "Score moyen des responsables politiques par parti, pour que chacun puisse vérifier si la notation penche d'un côté.",
    avg: "moy.", records: "Faits et sources", noRecords: "Aucun fait vérifié pour l'instant", source: "Source",
    methodTitle: "Comment la note est calculée",
    method: [
      "<b>Qui figure</b> : les responsables politiques sont déterminés par les circonscriptions du lieu de l'agression et du domicile de la victime, quel que soit leur parti. Les personnalités publiques figurent dès qu'elles réagissent publiquement et ne sont jamais pénalisées pour leur silence.",
      "<b>Paroles</b> : seule la meilleure déclaration compte. Condoléances générales 4, qualifier les faits de crime 8, condamner clairement l'agresseur et exiger des comptes 14, avec une demande concrète 20.",
      "<b>Présence</b> : rendre visite à la famille, assister à une veillée ou se rendre sur les lieux, 8 à chaque fois, jusqu'à 15.",
      "<b>Action</b> : une démarche officielle, une mobilisation ou un engagement de moyens, 15 chacun ; un résultat vérifiable 20 ; jusqu'à 50. Les promesses seules ne rapportent rien.",
      "<b>Plus de pouvoir, moins de crédit pour les paroles</b> : les responsables ayant une autorité directe sur l'affaire ne reçoivent que la moitié des points pour les paroles et la présence, et perdent 20 points en cas de silence.",
      "<b>Pénalités</b> : blâmer la victime ou minimiser les faits −30 ; diffuser de fausses informations −15 ; se contenter d'attaquer l'autre parti sans rien faire −10.",
      "<b>Classement mixte</b> : tout le monde est noté sur la même échelle de 100, ce qui permet un classement commun.",
    ],
    methodLink: "Méthodologie complète (en anglais) →",
    creditsTitle: "Crédits photo",
    footer: "Toutes les données et modifications sont publiques sur GitHub. Ouvrez une issue pour ajouter une source ou contester une note.",
    band: { good: "S'est mobilisé·e", some: "Quelques actions", token: "Geste symbolique", fail: "Défaillant·e / nuisible", unchecked: "Non vérifié" },
    tier: { A: "Autorité directe", B: "Élu·e local·e", C: "Volontaire", P: "Personnalité publique" },
    party: { D: "Démocrate", R: "Républicain", I: "Indépendant" },
  },
};

// Role keys used in data files. Unknown keys fall back to the raw value.
const ROLES = {
  president:           { zh: "总统", en: "President", es: "Presidente", fr: "Président" },
  governor:            { zh: "州长", en: "Governor", es: "Gobernador", fr: "Gouverneur" },
  mayor:               { zh: "市长", en: "Mayor", es: "Alcalde", fr: "Maire" },
  district_attorney:   { zh: "地区检察官", en: "District Attorney", es: "Fiscal de distrito", fr: "Procureur de district" },
  attorney_general:    { zh: "州总检察长", en: "Attorney General", es: "Fiscal general", fr: "Procureur général" },
  police_commissioner: { zh: "警察局长", en: "Police Commissioner", es: "Comisionado de policía", fr: "Chef de la police" },
  us_senator:          { zh: "联邦参议员", en: "U.S. Senator", es: "Senador federal", fr: "Sénateur fédéral" },
  us_rep:              { zh: "联邦众议员", en: "U.S. Representative", es: "Representante federal", fr: "Représentant fédéral" },
  state_senator:       { zh: "州参议员", en: "State Senator", es: "Senador estatal", fr: "Sénateur d'État" },
  state_assembly:      { zh: "州众议员", en: "State Assembly Member", es: "Asambleísta estatal", fr: "Député d'État" },
  borough_president:   { zh: "区长", en: "Borough President", es: "Presidente del distrito", fr: "Président d'arrondissement" },
  council_member:      { zh: "市议员", en: "Council Member", es: "Concejal", fr: "Conseiller municipal" },
  athlete:             { zh: "运动员", en: "Athlete", es: "Deportista", fr: "Athlète" },
  actor:               { zh: "演员", en: "Actor", es: "Actor", fr: "Acteur" },
  musician:            { zh: "音乐人", en: "Musician", es: "Músico", fr: "Musicien" },
  business_leader:     { zh: "企业家", en: "Business leader", es: "Empresario", fr: "Chef d'entreprise" },
  journalist:          { zh: "记者", en: "Journalist", es: "Periodista", fr: "Journaliste" },
  creator:             { zh: "网络创作者", en: "Online creator", es: "Creador de contenido", fr: "Créateur de contenu" },
  community_leader:    { zh: "社区领袖", en: "Community leader", es: "Líder comunitario", fr: "Responsable associatif" },
};

const I18n = {
  lang: "en",
  init() {
    const q = new URLSearchParams(location.search).get("lang");
    const saved = localStorage.getItem("lang");
    const nav = (navigator.language || "en").slice(0, 2);
    this.lang = [q, saved, nav].find((l) => l && UI[l]) || "en";
    document.documentElement.lang = this.lang === "zh" ? "zh-CN" : this.lang;
  },
  set(l) { if (UI[l]) { this.lang = l; localStorage.setItem("lang", l); this.init(); } },
  t(key) { return UI[this.lang][key] ?? UI.en[key] ?? key; },
  // Data text may be a plain string or { zh, en, es, fr }.
  pick(v) {
    if (v == null) return "";
    if (typeof v === "string") return v;
    return v[this.lang] ?? v.en ?? Object.values(v)[0] ?? "";
  },
  role(key) { return ROLES[key] ? this.pick(ROLES[key]) : this.pick(key); },
};
