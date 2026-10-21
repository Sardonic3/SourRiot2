// =====================================================================
//  SOUR RIOT · Vedas content
//  Add hymns by copying an entry in HYMNS. Every verse can carry three
//  commentary layers: traditional, scholarly, modern (leave '' if none).
//
//  Seed texts: Sanskrit from the standard Samhita texts; English from
//  Ralph T. H. Griffith's translations (1889–1899, public domain).
//  Check every verse against your chosen edition before launch.
// =====================================================================

export const VEDAS = [
  {
    id: 'rig', name: 'Rig Veda', deva: 'ऋग्वेद',
    blurb: 'The oldest of the four: 1,028 hymns in 10 books (Mandalas), praising Agni, Indra, Soma and the forces of nature.',
    layers: [
      { name: 'Samhita', about: 'The hymns themselves, arranged in 10 Mandalas.', parts: ['Mandala 1', 'Mandala 3', 'Mandala 10'] },
      { name: 'Brahmanas', about: 'Prose guides to the rituals.', parts: ['Aitareya Brahmana', 'Kaushitaki Brahmana'] },
      { name: 'Aranyakas', about: '"Forest texts" that turn ritual into meditation.', parts: ['Aitareya Aranyaka', 'Kaushitaki Aranyaka'] },
      { name: 'Upanishads', about: 'Philosophy on the self and reality.', parts: ['Aitareya Upanishad', 'Kaushitaki Upanishad'] },
    ],
  },
  {
    id: 'yajur', name: 'Yajur Veda', deva: 'यजुर्वेद',
    blurb: 'The Veda of ritual formulas, in two schools: Shukla (White) and Krishna (Black).',
    layers: [
      { name: 'Samhita', about: 'Sacrificial formulas: Vajasaneyi (Shukla) and Taittiriya (Krishna).', parts: ['Vajasaneyi Samhita'] },
      { name: 'Brahmanas', about: 'Prose guides to the rituals.', parts: ['Shatapatha Brahmana', 'Taittiriya Brahmana'] },
      { name: 'Aranyakas', about: 'Forest texts.', parts: ['Taittiriya Aranyaka', 'Brihad Aranyaka'] },
      { name: 'Upanishads', about: 'Philosophy on the self and reality.', parts: ['Isha', 'Brihadaranyaka', 'Taittiriya', 'Katha', 'Shvetashvatara'] },
    ],
  },
  {
    id: 'sama', name: 'Sama Veda', deva: 'सामवेद',
    blurb: 'The Veda of melodies: verses, mostly from the Rig Veda, set to chant in the Soma rituals.',
    layers: [
      { name: 'Samhita', about: 'Two collections of verses: Purvarchika and Uttararchika.', parts: ['Purvarchika'] },
      { name: 'Brahmanas', about: 'Prose guides to the rituals.', parts: ['Tandya (Panchavimsha) Brahmana', 'Jaiminiya Brahmana'] },
      { name: 'Aranyakas', about: 'Forest texts.', parts: ['Jaiminiya Upanishad Brahmana'] },
      { name: 'Upanishads', about: 'Philosophy on the self and reality.', parts: ['Chandogya', 'Kena'] },
    ],
  },
  {
    id: 'atharva', name: 'Atharva Veda', deva: 'अथर्ववेद',
    blurb: 'Hymns for everyday life: healing, protection, home, kingship and the Earth, in 20 books (Kandas).',
    layers: [
      { name: 'Samhita', about: 'About 730 hymns in 20 Kandas.', parts: ['Kanda 12'] },
      { name: 'Brahmanas', about: 'Prose guides to the rituals.', parts: ['Gopatha Brahmana'] },
      { name: 'Upanishads', about: 'Philosophy on the self and reality.', parts: ['Mundaka', 'Mandukya', 'Prashna'] },
    ],
  },
];

export const THEMES = [
  { id: 'deities', name: 'Deities', about: 'Agni, Savitar and the gods the hymns address.' },
  { id: 'cosmos', name: 'Cosmology', about: 'How the world began, and the questions the seers asked.' },
  { id: 'prayer', name: 'Prayer and meditation', about: 'Verses still chanted every day.' },
  { id: 'earth', name: 'Earth and nature', about: 'The land, the elements and our place in them.' },
  { id: 'philosophy', name: 'Philosophy', about: 'The self, renunciation and the one reality.' },
];

const GRIFFITH_RV = 'Translation: Ralph T. H. Griffith, The Hymns of the Rigveda (1896), public domain.';

export const HYMNS = [
  {
    id: '1.1', veda: 'rig', part: 'Mandala 1', title: 'Hymn to Agni', deity: 'Agni', seer: 'Madhuchchhandas Vaishvamitra',
    themes: ['deities'], source: GRIFFITH_RV,
    verses: [
      { sa: 'अग्निमीळे पुरोहितं यज्ञस्य देवमृत्विजम् ।\nहोतारं रत्नधातमम् ॥',
        tr: 'agnim īḷe purohitaṃ yajñasya devam ṛtvijam |\nhotāraṃ ratnadhātamam ||',
        en: 'I laud Agni, the chosen Priest, God, minister of sacrifice, the hotar, lavishest of wealth.' },
      { sa: 'अग्निः पूर्वेभिरृषिभिरीड्यो नूतनैरुत ।\nस देवाँ एह वक्षति ॥',
        tr: 'agniḥ pūrvebhir ṛṣibhir īḍyo nūtanair uta |\nsa devāṃ eha vakṣati ||',
        en: 'Worthy is Agni to be praised by living as by ancient seers. He shall bring hitherward the Gods.' },
      { sa: 'अग्निना रयिमश्नवत्पोषमेव दिवेदिवे ।\nयशसं वीरवत्तमम् ॥',
        tr: 'agninā rayim aśnavat poṣam eva dive-dive |\nyaśasaṃ vīravattamam ||',
        en: 'Through Agni man obtaineth wealth, yea, plenty waxing day by day, most rich in heroes, glorious.' },
      { sa: 'अग्ने यं यज्ञमध्वरं विश्वतः परिभूरसि ।\nस इद्देवेषु गच्छति ॥',
        tr: 'agne yaṃ yajñam adhvaraṃ viśvataḥ paribhūr asi |\nsa id deveṣu gacchati ||',
        en: 'Agni, the perfect sacrifice which thou encompassest about verily goeth to the Gods.' },
      { sa: 'अग्निर्होता कविक्रतुः सत्यश्चित्रश्रवस्तमः ।\nदेवो देवेभिरा गमत् ॥',
        tr: 'agnir hotā kavikratuḥ satyaś citraśravastamaḥ |\ndevo devebhir ā gamat ||',
        en: 'May Agni, sapient-minded Priest, truthful, most gloriously great, the God, come hither with the Gods.' },
      { sa: 'यदङ्ग दाशुषे त्वमग्ने भद्रं करिष्यसि ।\nतवेत्तत्सत्यमङ्गिरः ॥',
        tr: 'yad aṅga dāśuṣe tvam agne bhadraṃ kariṣyasi |\ntavet tat satyam aṅgiraḥ ||',
        en: 'Whatever blessing, Agni, thou wilt grant unto thy worshipper, that, Angiras, is indeed thy truth.' },
      { sa: 'उप त्वाग्ने दिवेदिवे दोषावस्तर्धिया वयम् ।\nनमो भरन्त एमसि ॥',
        tr: 'upa tvāgne dive-dive doṣāvastar dhiyā vayam |\nnamo bharanta emasi ||',
        en: 'To thee, dispeller of the night, O Agni, day by day with prayer bringing thee reverence, we come.' },
      { sa: 'राजन्तमध्वराणां गोपामृतस्य दीदिविम् ।\nवर्धमानं स्वे दमे ॥',
        tr: 'rājantam adhvarāṇāṃ gopām ṛtasya dīdivim |\nvardhamānaṃ sve dame ||',
        en: 'Ruler of sacrifices, guard of Law eternal, radiant One, increasing in thine own abode.' },
      { sa: 'स नः पितेव सूनवेऽग्ने सूपायनो भव ।\nसचस्वा नः स्वस्तये ॥',
        tr: "sa naḥ piteva sūnave 'gne sūpāyano bhava |\nsacasvā naḥ svastaye ||",
        en: 'Be to us easy of approach, even as a father to his son: Agni, be with us for our weal.' },
    ],
  },
  {
    id: '3.62.10', veda: 'rig', part: 'Mandala 3', title: 'The Gayatri Mantra', deity: 'Savitar', seer: 'Vishvamitra',
    themes: ['prayer', 'deities'], source: GRIFFITH_RV,
    verses: [
      { sa: 'तत्सवितुर्वरेण्यं भर्गो देवस्य धीमहि ।\nधियो यो नः प्रचोदयात् ॥',
        tr: 'tat savitur vareṇyaṃ bhargo devasya dhīmahi |\ndhiyo yo naḥ pracodayāt ||',
        en: 'May we attain that excellent glory of Savitar the God: so may he stimulate our prayers.' },
    ],
  },
  {
    id: '10.129', veda: 'rig', part: 'Mandala 10', title: 'Nasadiya Sukta, the Hymn of Creation', deity: 'Creation', seer: 'Prajapati Parameshthin',
    themes: ['cosmos', 'philosophy'], source: GRIFFITH_RV,
    verses: [
      { sa: 'नासदासीन्नो सदासीत्तदानीं नासीद्रजो नो व्योमा परो यत् ।\nकिमावरीवः कुह कस्य शर्मन्नम्भः किमासीद्गहनं गभीरम् ॥',
        tr: 'nāsad āsīn no sad āsīt tadānīṃ nāsīd rajo no vyomā paro yat |\nkim āvarīvaḥ kuha kasya śarmann ambhaḥ kim āsīd gahanaṃ gabhīram ||',
        en: 'Then was not non-existent nor existent: there was no realm of air, no sky beyond it. What covered in, and where? and what gave shelter? Was water there, unfathomed depth of water?' },
      { sa: 'न मृत्युरासीदमृतं न तर्हि न रात्र्या अह्न आसीत्प्रकेतः ।\nआनीदवातं स्वधया तदेकं तस्माद्धान्यन्न परः किञ्चनास ॥',
        tr: 'na mṛtyur āsīd amṛtaṃ na tarhi na rātryā ahna āsīt praketaḥ |\nānīd avātaṃ svadhayā tad ekaṃ tasmād dhānyan na paraḥ kiṃ canāsa ||',
        en: "Death was not then, nor was there aught immortal: no sign was there, the day's and night's divider. That One Thing, breathless, breathed by its own nature: apart from it was nothing whatsoever." },
      { sa: 'तम आसीत्तमसा गूळ्हमग्रेऽप्रकेतं सलिलं सर्वमा इदम् ।\nतुच्छ्येनाभ्वपिहितं यदासीत्तपसस्तन्महिनाजायतैकम् ॥',
        tr: "tama āsīt tamasā gūḷham agre 'praketaṃ salilaṃ sarvam ā idam |\ntucchyenābhv apihitaṃ yad āsīt tapasas tan mahinājāyataikam ||",
        en: 'Darkness there was: at first concealed in darkness this All was indiscriminated chaos. All that existed then was void and formless: by the great power of Warmth was born that Unit.' },
      { sa: 'कामस्तदग्रे समवर्तताधि मनसो रेतः प्रथमं यदासीत् ।\nसतो बन्धुमसति निरविन्दन्हृदि प्रतीष्या कवयो मनीषा ॥',
        tr: 'kāmas tad agre sam avartatādhi manaso retaḥ prathamaṃ yad āsīt |\nsato bandhum asati nir avindan hṛdi pratīṣyā kavayo manīṣā ||',
        en: "Thereafter rose Desire in the beginning, Desire, the primal seed and germ of Spirit. Sages who searched with their heart's thought discovered the existent's kinship in the non-existent." },
      { sa: 'तिरश्चीनो विततो रश्मिरेषामधः स्विदासी३दुपरि स्विदासी३त् ।\nरेतोधा आसन्महिमान आसन्स्वधा अवस्तात्प्रयतिः परस्तात् ॥',
        tr: 'tiraścīno vitato raśmir eṣām adhaḥ svid āsī3d upari svid āsī3t |\nretodhā āsan mahimāna āsan svadhā avastāt prayatiḥ parastāt ||',
        en: 'Transversely was their severing line extended: what was above it then, and what below it? There were begetters, there were mighty forces, free action here and energy up yonder.' },
      { sa: 'को अद्धा वेद क इह प्र वोचत्कुत आजाता कुत इयं विसृष्टिः ।\nअर्वाग्देवा अस्य विसर्जनेनाथा को वेद यत आबभूव ॥',
        tr: 'ko addhā veda ka iha pra vocat kuta ājātā kuta iyaṃ visṛṣṭiḥ |\narvāg devā asya visarjanenāthā ko veda yata ābabhūva ||',
        en: "Who verily knows and who can here declare it, whence it was born and whence comes this creation? The Gods are later than this world's production. Who knows then whence it first came into being?" },
      { sa: 'इयं विसृष्टिर्यत आबभूव यदि वा दधे यदि वा न ।\nयो अस्याध्यक्षः परमे व्योमन्सो अङ्ग वेद यदि वा न वेद ॥',
        tr: 'iyaṃ visṛṣṭir yata ābabhūva yadi vā dadhe yadi vā na |\nyo asyādhyakṣaḥ parame vyoman so aṅga veda yadi vā na veda ||',
        en: 'He, the first origin of this creation, whether he formed it all or did not form it, whose eye controls this world in highest heaven, he verily knows it, or perhaps he knows not.' },
    ],
  },
  {
    id: 'vs-40.1', veda: 'yajur', part: 'Vajasaneyi Samhita', title: 'Isha Upanishad, verse 1', deity: 'The Lord (Isha)', seer: '',
    themes: ['philosophy'], source: 'Vajasaneyi Samhita 40.1 (the opening of the Isha Upanishad). Translation: Ralph T. H. Griffith, The Texts of the White Yajurveda (1899), public domain.',
    verses: [
      { sa: 'ईशा वास्यमिदं सर्वं यत्किञ्च जगत्यां जगत् ।\nतेन त्यक्तेन भुञ्जीथा मा गृधः कस्यस्विद्धनम् ॥',
        tr: 'īśā vāsyam idaṃ sarvaṃ yat kiñca jagatyāṃ jagat |\ntena tyaktena bhuñjīthā mā gṛdhaḥ kasya svid dhanam ||',
        en: 'Enwrapped in the Lord is all, yea, every moving thing on earth. With this renunciation feed thyself; covet not the wealth of any man.' },
    ],
  },
  {
    id: 'sv-1.1', veda: 'sama', part: 'Purvarchika', title: 'The opening verse to Agni', deity: 'Agni', seer: 'Bharadvaja',
    themes: ['deities'], source: 'Sama Veda Purvarchika 1.1. Translation: Ralph T. H. Griffith, The Hymns of the Samaveda (1893), public domain.',
    verses: [
      { sa: 'अग्न आ याहि वीतये गृणानो हव्यदातये ।\nनि होता सत्सि बर्हिषि ॥',
        tr: 'agna ā yāhi vītaye gṛṇāno havyadātaye |\nni hotā satsi barhiṣi ||',
        en: 'Come, Agni, praised with song, to feast and sacrificial offering: sit as Priest upon the holy grass.' },
    ],
  },
  {
    id: 'av-12.1.1', veda: 'atharva', part: 'Kanda 12', title: 'Bhumi Sukta, Hymn to the Earth, verse 1', deity: 'Prithvi (Earth)', seer: 'Atharvan',
    themes: ['earth'], source: 'Atharva Veda 12.1.1. Translation: Ralph T. H. Griffith, The Hymns of the Atharvaveda (1895), public domain.',
    verses: [
      { sa: 'सत्यं बृहदृतमुग्रं दीक्षा तपो ब्रह्म यज्ञः पृथिवीं धारयन्ति ।\nसा नो भूतस्य भव्यस्य पत्न्युरुं लोकं पृथिवी नः कृणोतु ॥',
        tr: 'satyaṃ bṛhad ṛtam ugraṃ dīkṣā tapo brahma yajñaḥ pṛthivīṃ dhārayanti |\nsā no bhūtasya bhavyasya patny uruṃ lokaṃ pṛthivī naḥ kṛṇotu ||',
        en: 'Truth, high and potent Law, the Consecrating Rite, Fervour, Brahma, and Sacrifice uphold the Earth. May she, the Queen of all that is and is to be, may Prithivi make ample space and room for us.' },
    ],
  },
];

// Commentary layers per hymn id → per verse index. Fill these in as you source them.
export const COMMENTARY = {
  // '1.1': { 0: { traditional: '…', scholarly: '…', modern: '…' } },
};
