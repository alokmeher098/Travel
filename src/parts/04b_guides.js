
/* =============================================================================
   AUTO GUIDES — every place in PLACE_DATA gets a guide built from its state's
   food, shopping, activities and tips, plus nearby places in the same state.
   Format: State|emoji|colour1|colour2|food|shopping|activities|tips|packing
   (items split by ";", name and note split by "~")
   ============================================================================= */
const STATE_GUIDE_DATA = `Andhra Pradesh|🛕|#7a3b1d|#e0a04a|Pesarattu~Green-gram dosa with ginger chutney;Gongura pickle & rice~Tangy sorrel-leaf classic;Andhra meals~Spicy thali on banana leaf;Pootharekulu~Paper-thin sweet from Atreyapuram|Kondapalli toys~Light wooden toys;Mangalagiri cotton~Handloom sarees & fabric;Kalamkari~Hand-painted textiles;Tirupati laddu~Temple prasadam|Temple darshan~Book Tirumala slots online;Araku coffee trail~Plantations & tribal museum;Beach walk at RK Beach~Visakhapatnam sunsets;Borra Caves~Limestone caves near Araku|Food is spicy — ask for "less karam" if needed.;Tirumala has a dress code; book darshan early.|Cotton clothes;Sunscreen;Modest temple wear
Arunachal Pradesh|🏔️|#24435a|#8fb7c9|Thukpa~Noodle soup;Momos~Steamed dumplings;Apong~Local rice beer;Pika pila~Bamboo-shoot pickle|Handwoven shawls~Tribal motifs;Bamboo & cane craft~Baskets and mugs;Thangka paintings~Buddhist art in Tawang|Monastery visit~Tawang & Bomdila;Lake hopping~Sela & Madhuri lakes;Village homestays~Ziro & Mechuka;Trekking~Guided mountain trails|Indian visitors need an Inner Line Permit (ILP) — apply online.;Roads close with landslides; keep buffer days.|Thermal wear;Warm jacket;Rain cover;ID copies for ILP
Assam|🍃|#1f5a3a|#9cc27a|Masor tenga~Light sour fish curry;Pitha~Rice cakes, big at Bihu;Duck with ash gourd~Assamese favourite;Assam tea~Strong, malty brew|Assam tea~From estates and Guwahati;Muga & Eri silk~Golden silk sarees;Bell metal~Sarthebari craft;Japi~Traditional bamboo hat|Jeep safari~Kaziranga rhinos (Nov–Apr);Brahmaputra cruise~Sunset river trips;Tea estate visit~Jorhat & Dibrugarh;Majuli~River island culture|Kaziranga is closed in monsoon (May–Oct).;Sunrise is early — plan mornings well.|Light cottons;Rain jacket;Insect repellent
Bihar|☸️|#6b3d1e|#d6a45a|Litti chokha~Roasted wheat balls with mash;Sattu paratha~Gram-flour stuffing;Khaja~Layered sweet from Silao;Champaran mutton~Slow-cooked handi meat|Madhubani paintings~Folk art;Bhagalpur silk~Tussar sarees;Sikki grass craft~Golden grass items|Bodh Gaya temples~Mahabodhi & monasteries;Nalanda ruins~Ancient university;Rajgir ropeway~Vishwa Shanti Stupa;Ganga ghats~Patna riverside|Best season is Oct–Mar; summers are very hot.;Carry cash for small towns.|Cotton clothes;Scarf for temples;Sunscreen
Chhattisgarh|🌳|#2d4a24|#a7b86a|Chila~Rice-flour pancake;Fara~Steamed rice dumplings;Bafauri~Steamed gram snack;Muthia~Rice-flour bites|Dhokra~Bell-metal tribal craft;Kosa silk~Champa sarees;Bastar wrought iron~Tribal figures|Chitrakote Falls~India's widest waterfall;Kanger Valley~Caves & forest;Tribal haats~Bastar weekly markets;Sirpur~Ancient temples|Check local advisories for remote Bastar areas.;Waterfalls are fullest Jul–Oct.|Comfortable shoes;Rain jacket;Insect repellent
Goa|🏖️|#0f6e8c|#e2a35b|Goan fish curry rice~Coconut-kokum curry;Pork vindaloo~Tangy Goan-Portuguese dish;Bebinca~Layered dessert;Ros omelette~Street-side favourite|Anjuna flea market~Wednesday market;Mapusa Friday market~Spices & sausages;Cashews & feni~Take-home treats|Beach hopping~North & South Goa;Water sports~Baga & Calangute;Old Goa churches~UNESCO heritage;Spice farm tour~Ponda|Rent a scooter and carry your licence.;Beach shacks shut Jun–Sep.|Sunscreen;Swimwear;Flip-flops
Gujarat|🦁|#8a3d1a|#efb45a|Dhokla & khandvi~Soft gram-flour snacks;Gujarati thali~Sweet-salty spread;Undhiyu~Winter mixed veg;Fafda jalebi~Classic breakfast|Bandhani~Tie-dye fabrics;Patola~Patan double-ikat silk;Kutch embroidery~Mirror work;Khakhra & snacks~Packed treats|Rann Utsav~White desert (Nov–Feb);Gir safari~Asiatic lions;Statue of Unity~Ekta Nagar;Dwarka & Somnath~Temple circuit|Gujarat is a dry state — liquor needs a permit.;Most food is vegetarian and mildly sweet.|Cotton clothes;Sun hat;Comfortable sandals
Haryana|🌾|#5c4a1d|#cfb56a|Bajra roti & butter~Village staple;Kadhi pakora~Yoghurt curry;Hara dhania choliya~Green gram curry;Lassi~Tall glass, thick|Surajkund crafts~Fair in February;Phulkari~Embroidered dupattas;Pottery~Local terracotta|Surajkund fair~Crafts from all states;Kurukshetra~Brahma Sarovar;Sultanpur~Bird sanctuary (winter);Morni Hills~Haryana's hill getaway|Gurugram traffic is heavy at peak hours.;Winters are foggy; plan road trips by day.|Light jacket (winter);Sunscreen;Comfortable shoes
Himachal Pradesh|🏔️|#2f5d7c|#9fc3d6|Siddu~Steamed bun with walnut filling;Dham~Himachali festive meal;Trout~Fresh river fish;Thukpa & momos~Tibetan comfort food|Kullu shawls~Handloom wool;Himachali caps~Colourful topi;Tibetan markets~Prayer flags & jewellery;Apples & jams~Seasonal produce|Paragliding~Bir Billing & Solang;Short treks~Triund, Jogini;Café hopping~Old Manali, McLeod Ganj;River rafting~Beas, May–June|Carry woollens even in summer evenings.;Hill roads are slow — plan short daily drives.|Thermal wear;Woollen cap;Waterproof jacket;Lip balm
Jharkhand|🌲|#2e4b2a|#a5b56a|Dhuska~Fried rice-lentil bread;Litti chokha~Roasted wheat balls;Rugra~Monsoon mushroom curry;Thekua~Crisp festive sweet|Dhokra craft~Tribal metal art;Sohrai paintings~Wall-art style;Tussar silk~Handwoven fabric|Waterfalls~Hundru, Dassam, Jonha;Netarhat~Sunrise point;Betla~National park;Deoghar~Baidyanath temple|Waterfalls are best Jul–Oct.;Carry cash in rural areas.|Rain jacket;Comfortable shoes;Insect repellent
Karnataka|🛕|#6a3f1f|#d9a95b|Masala dosa~Crisp and buttery;Bisi bele bath~Spiced rice-lentil;Mysore pak~Ghee sweet;Coorg pandi curry~Pork with kachampuli|Mysore silk~Sarees & stoles;Channapatna toys~Lacquered wood;Sandalwood~Soaps & carvings;Coorg coffee~Estate beans|Heritage ruins~Hampi & Badami;Coffee estates~Coorg & Chikkamagaluru;Wildlife safari~Bandipur & Nagarhole;Beaches~Gokarna & Udupi|Bengaluru traffic is heavy — use the metro.;Temples may ask you to remove footwear and cover up.|Light jacket for hills;Umbrella;Comfortable sandals
Kerala|🌴|#1f5f4a|#9ccf8f|Appam & stew~Soft hoppers with coconut stew;Sadya~Banana-leaf feast;Karimeen pollichathu~Pearl-spot fish in leaf;Puttu & kadala~Classic breakfast|Spices~Cardamom, pepper from Kumily;Kasavu sarees~Gold-bordered cotton;Banana chips~Coconut-oil fried;Ayurvedic oils~Certified shops|Houseboat cruise~Alappuzha backwaters;Tea gardens~Munnar;Ayurveda~Massage & therapies;Kathakali show~Evening performances|Monsoon (Jun–Aug) is heavy but green.;Book houseboats from licensed operators.|Light cottons;Umbrella;Mosquito repellent
Madhya Pradesh|🐅|#5a3a1c|#d1a35a|Poha jalebi~Indore breakfast;Bhutte ka kees~Grated corn snack;Dal bafla~MP's dal baati;Malpua~Sweet pancakes|Chanderi sarees~Light silk-cotton;Maheshwari fabric~Handloom;Bagh prints~Block-printed textiles|Tiger safari~Kanha, Bandhavgarh, Pench;Khajuraho temples~UNESCO site;Ujjain Mahakal~Bhasma aarti;Bhedaghat~Marble rocks boat ride|Parks close in monsoon (Jul–Sep).;Book safari slots online early.|Cotton clothes;Light jacket (winter);Hat
Maharashtra|🏰|#7a2f2a|#e5a35a|Vada pav~Mumbai's favourite;Misal pav~Spicy sprouts curry;Puran poli~Sweet flatbread;Kolhapuri mutton~Fiery red curry|Paithani sarees~Silk with peacock motifs;Kolhapuri chappals~Leather sandals;Street shopping~Mumbai markets|Forts & treks~Sahyadri hills;Ajanta & Ellora~UNESCO caves;Konkan beaches~Ratnagiri & Sindhudurg;Hill stations~Lonavala & Mahabaleshwar|Monsoon (Jun–Sep) is great for ghats but slippery.;Use local trains off-peak in Mumbai.|Umbrella;Comfortable shoes;Light cottons
Manipur|🌸|#4a2d4a|#c79acb|Eromba~Mashed veg with fish;Chak-hao kheer~Black-rice pudding;Singju~Spicy salad;Kangshoi~Light stew|Handloom~Phanek & shawls;Black pottery~Longpi ware;Ima Keithel~All-women market|Loktak Lake~Floating phumdis;Keibul Lamjao~Floating national park;Kangla Fort~Historic site;Andro village~Pottery & culture|Check travel advisories before you go.;Carry cash; ATMs are limited.|Light woollens;Rain jacket;ID copies
Meghalaya|☁️|#24484f|#8fc0bb|Jadoh~Rice cooked with meat;Dohneiiong~Pork with black sesame;Pumaloi~Steamed rice cake;Tungrymbai~Fermented soybean|Khasi shawls~Woven local wear;Cane & bamboo~Baskets;Organic spices~Lakadong turmeric|Living root bridges~Nongriat & Mawlynnong;Dawki~Crystal-clear river boating;Caves~Mawsmai & Laitmawsiang;Waterfalls~Nohkalikai & Seven Sisters|One of the wettest places — rain any time.;Hire local guides for treks.|Rain jacket;Waterproof shoes;Light woollens
Mizoram|🌿|#1f4a3a|#8ebf9a|Bai~Boiled veg & pork stew;Vawksa rep~Smoked pork;Koat pitha~Rice-banana fritters;Sawhchiar~Rice & meat porridge|Puan~Traditional woven cloth;Bamboo crafts~Local markets;Ngotekherh~Bara Bazar, Aizawl|Reiek~Hill viewpoint;Vantawng Falls~Highest falls;Tam Dil~Lake picnic;Phawngpui~Blue Mountain trek|Indian visitors need an Inner Line Permit.;Sundays are quiet — most shops close.|Light woollens;Rain jacket;ID copies
Nagaland|🪶|#3a2d24|#c49a6a|Smoked pork~With bamboo shoot;Axone~Fermented soybean dishes;Galho~Rice porridge;Naga chilli dishes~Raja mirchi heat|Naga shawls~Tribe-specific designs;Wood carvings~Village crafts;Beadwork~Jewellery|Hornbill Festival~Kisama, 1–10 Dec;Dzukou Valley~Trek & lilies;Khonoma~Green village;War cemetery~Kohima|Indian visitors need an Inner Line Permit.;Book December stays months ahead.|Warm layers;Trekking shoes;ID copies
Odisha|🛕|#6a2f1a|#dfa15a|Dalma~Lentils with veg;Chhena poda~Baked cheese sweet;Pakhala~Fermented rice;Dahi bara aloo dum~Cuttack street food|Pattachitra~Raghurajpur paintings;Sambalpuri sarees~Ikat weaves;Silver filigree~Cuttack tarakasi;Pipli appliqué~Colourful lamps|Jagannath temple~Puri;Sun temple~Konark;Chilika Lake~Dolphins & birds;Beaches~Gopalpur & Chandipur|Puri temple allows only Hindus inside.;Rath Yatra (Jun–Jul) is very crowded.|Cotton clothes;Sunscreen;Modest temple wear
Punjab|🌾|#7a4a1a|#e3b25a|Sarson da saag & makki roti~Winter classic;Amritsari kulcha~Stuffed bread;Chole bhature~Hearty breakfast;Lassi~Thick and sweet|Phulkari~Embroidered dupattas;Punjabi juttis~Embroidered footwear;Papad & wadiyan~Amritsar specials|Golden Temple~Langar & evening palki;Wagah Border~Beating Retreat ceremony;Jallianwala Bagh~Memorial;Village tourism~Farm stays|Cover your head at gurdwaras; scarves are provided.;Reach Wagah early for seats.|Head scarf;Warm layers (winter);Comfortable shoes
Rajasthan|🏰|#b4523c|#e8a96b|Dal baati churma~Rajasthan's signature;Laal maas~Fiery mutton;Pyaaz kachori~Crisp breakfast;Ghewar~Honeycomb sweet|Block prints~Sanganer & Bagru;Bandhej~Tie-dye fabric;Jewellery~Silver & kundan;Mojaris~Leather footwear|Fort & palace tours~Amber, Mehrangarh;Desert safari~Jaisalmer dunes;Lake boating~Udaipur;Tiger safari~Ranthambore|Summers (Apr–Jun) are very hot.;Bargain politely in bazaars.|Sun hat;Sunglasses;Light cottons;Shawl for desert nights
Sikkim|🏔️|#244a5f|#9ac0d2|Momos~Steamed dumplings;Thukpa~Noodle soup;Phagshapa~Pork with radish;Sel roti~Ring-shaped rice bread|Thangka~Buddhist paintings;Sikkim tea~Temi estate;Woollen carpets~Handwoven|Tsomgo Lake~Glacial lake;Yumthang~Valley of flowers;Monasteries~Rumtek & Pemayangtse;Nathula~Indo-China border (permit)|North Sikkim and Nathula need permits via agents.;Plastic bottles are restricted in many areas.|Thermal wear;Warm jacket;Reusable bottle
Tamil Nadu|🛕|#7a2f1a|#e0a35a|Idli, dosa & filter coffee~Breakfast staples;Chettinad chicken~Spicy peppery curry;Pongal~Rice-lentil comfort;Madurai jigarthanda~Cool sweet drink|Kanchipuram silk~Rich sarees;Bronze idols~Swamimalai;Chettinad tiles & antiques~Karaikudi;Nilgiri tea~Ooty & Coonoor|Temple circuit~Madurai, Thanjavur, Rameswaram;Hill stations~Ooty & Kodaikanal;Shore temples~Mamallapuram;Sunrise~Kanyakumari|Dress modestly and remove footwear in temples.;April–June is hot in the plains.|Cotton clothes;Light jacket for hills;Sunscreen
Telangana|🕌|#5a2d3a|#d29a7a|Hyderabadi biryani~Dum-cooked classic;Haleem~Ramadan special;Irani chai & Osmania biscuit~Café ritual;Qubani ka meetha~Apricot dessert|Laad Bazaar~Bangles near Charminar;Pearls~Hyderabad pearls;Pochampally ikat~Handloom sarees;Bidriware~Metal inlay craft|Charminar & Old City~Heritage walk;Golconda Fort~Sound & light show;Ramappa temple~UNESCO site;Nagarjuna Sagar~Dam & island|Old City lanes are busy — go early.;Summers (Apr–Jun) are very hot.|Cotton clothes;Sunscreen;Comfortable shoes
Tripura|🏯|#3a4a2a|#a7bf7a|Mui borok~Tribal dishes with berma;Chakhwi~Bamboo-shoot stew;Wahan mosdeng~Pork salad;Awan bangwi~Steamed rice cakes|Bamboo & cane~Fine crafts;Risa~Handwoven cloth;Agar~Fragrant wood items|Neermahal~Lake palace;Ujjayanta Palace~Agartala;Unakoti~Rock carvings;Jampui Hills~Orange festival (Nov)|Carry cash; ATMs are fewer outside Agartala.;Winter (Oct–Mar) is the best time.|Light woollens;Rain jacket;Comfortable shoes
Uttar Pradesh|🕌|#6a3a2a|#dba27a|Lucknowi kebabs~Galouti & tunday;Banarasi paan & chaat~Varanasi treats;Petha~Agra's sweet;Bedmi puri~Mathura breakfast|Chikankari~Lucknow embroidery;Banarasi silk~Sarees;Marble inlay~Agra craft;Brassware~Moradabad|Taj Mahal~Sunrise visit;Ganga aarti~Varanasi ghats;Ram Mandir~Ayodhya;Braj circuit~Mathura & Vrindavan|Taj Mahal is closed on Fridays.;Winters are foggy — trains can run late.|Warm layers (winter);Cotton clothes (summer);Comfortable shoes
Uttarakhand|⛰️|#2f4f5f|#9cbfc9|Kafuli~Spinach curry;Aloo ke gutke~Spiced potatoes;Bal mithai~Almora sweet;Bhatt ki churkani~Black soybean curry|Woollens~Shawls & caps;Aipan art~Kumaoni folk art;Organic produce~Honey, rajma, pulses|Char Dham~Yatra (May–Nov);Rafting~Rishikesh;Corbett safari~Tigers & elephants;Treks~Valley of Flowers, Kedarkantha|Register online for Char Dham yatra.;Monsoon brings landslides — keep buffer days.|Warm layers;Rain jacket;Trekking shoes
West Bengal|🐯|#2a3a5a|#9aa7d0|Kosha mangsho~Slow-cooked mutton;Macher jhol~Fish curry;Rosogolla & mishti doi~Sweets;Kathi roll~Kolkata street food|Tant sarees~Bengal cotton;Darjeeling tea~Estate leaf;Terracotta~Bishnupur craft;New Market~Kolkata shopping|Victoria Memorial~Kolkata icon;Toy train~Darjeeling;Sundarbans~Mangrove boat safari;Tiger Hill~Kanchenjunga sunrise|Durga Puja (Sep–Oct) is magical but crowded.;Hills get cold — pack layers.|Light woollens;Umbrella;Comfortable shoes
Andaman and Nicobar Islands|🏝️|#0f5f7a|#7fcfd0|Fresh seafood~Grilled catch of the day;Fish curry~Coconut-based;Tandoori lobster~Havelock speciality;Coconut water~Everywhere|Shell & pearl items~Buy only from licensed shops;Handicrafts~Sagarika emporium;Spices~Local markets|Scuba diving~Havelock & Neil;Radhanagar Beach~Sunset;Cellular Jail~Light & sound show;Glass-bottom boat~Coral viewing|Book ferries early in peak season.;Taking coral or shells out is illegal.|Swimwear;Reef-safe sunscreen;Waterproof bag
Chandigarh|🌳|#3a4a3a|#a9c29a|Chole bhature~Punjabi breakfast;Amritsari fish~Fried fish;Butter chicken~North Indian classic;Lassi~Thick and sweet|Sector 17~Main shopping plaza;Phulkari~Embroidery;Elante~Big mall|Rock Garden~Nek Chand's art;Sukhna Lake~Boating & walks;Rose Garden~Spring blooms;Capitol Complex~Le Corbusier design|The city is planned in sectors — note your sector number.;Winters are cold and foggy.|Warm layers (winter);Comfortable shoes
Delhi|🏛️|#5a2f2a|#d39a6a|Chole bhature~Iconic breakfast;Parathas~Paranthe Wali Gali;Butter chicken~Delhi classic;Chaat~Chandni Chowk|Chandni Chowk~Wholesale lanes;Sarojini Nagar~Bargain fashion;Dilli Haat~Crafts from all states;Khan Market~Books & cafés|Monuments~Red Fort, Qutub Minar, Humayun's Tomb;India Gate~Evening walk;Akshardham~Temple & show;Food walk~Old Delhi|Use the Metro to beat traffic.;Air quality is poor in Nov–Jan.|Mask (winter);Warm layers;Comfortable shoes
Jammu and Kashmir|🏞️|#2a4a5f|#9fc3d6|Wazwan~Multi-course feast;Rogan josh~Kashmiri mutton;Kahwa~Saffron green tea;Rajma chawal~Jammu favourite|Pashmina~Shawls;Saffron~Pampore;Walnut wood carving~Boxes & décor;Papier-mâché~Painted craft|Shikara ride~Dal Lake;Gondola~Gulmarg;Pony rides~Pahalgam valleys;Vaishno Devi~Katra yatra|Prepaid SIMs from other states may not work — check.;Book houseboats with registered owners.|Warm jacket;Thermal wear;Gloves
Ladakh|🏔️|#3a5a7a|#b9d0e2|Thukpa~Noodle soup;Skyu~Pasta-veg stew;Butter tea~Salty yak-butter tea;Apricot jam~Local produce|Pashmina~Shawls;Tibetan crafts~Leh market;Dried apricots~Local snack|Pangong Tso~Blue lake;Nubra~Sand dunes & camels;Khardung La~High mountain pass;Monasteries~Hemis, Thiksey|Rest 1–2 days in Leh to acclimatise.;Inner Line Permits needed for some areas.|Thermal wear;Down jacket;Sunglasses;Lip balm
Lakshadweep|🐠|#0a6a7a|#8fe0d8|Tuna dishes~Fresh island catch;Octopus fry~Local speciality;Coconut sweets~Kalanji;Mus kavaab~Fish kebab|Coconut crafts~Island handicrafts;Coir items~Local co-ops|Snorkelling~Coral lagoons;Scuba~Agatti & Bangaram;Kayaking~Calm lagoons;Glass-bottom boat~Reef views|Entry permit required for all visitors.;Alcohol is restricted except Bangaram.|Swimwear;Reef-safe sunscreen;Permit copies
Puducherry|⛪|#2a5a6a|#e0b06a|French bakery~Croissants & crêpes;Creole cuisine~French-Tamil fusion;Seafood~Fresh catch;Filter coffee~South Indian style|Auroville crafts~Candles & pottery;Handmade paper~Local factory;Boutiques~White Town|White Town walk~French Quarter;Auroville~Matrimandir;Promenade Beach~Evening stroll;Paradise Beach~Boat ride|Rent a cycle for White Town.;Rock Beach road is pedestrian-only at night.|Cotton clothes;Sunscreen;Sandals
Dadra and Nagar Haveli and Daman and Diu|🏖️|#1f5f7a|#e0b07a|Seafood~Fresh fish & prawns;Portuguese-style curries~Local fusion;Tribal food~Silvassa|Duty-free items~Daman;Tribal crafts~Silvassa|Diu Fort~Sea fort;Beaches~Devka, Ghoghla, Nagoa;Naida Caves~Photo spot;Vanganga Lake~Silvassa|Liquor rules differ from nearby Gujarat.;Best season is Oct–Mar.|Sunscreen;Swimwear;Cotton clothes`;
const STATE_GUIDES = (() => {
  const items = s => s.split(';').map(x => x.split('~'));
  const out = {};
  STATE_GUIDE_DATA.trim().split('\n').forEach(line => {
    const [state, emoji, c1, c2, food, shopping, activities, tips, packing] = line.split('|');
    out[state] = { state, emoji, grad: `linear-gradient(135deg,${c1},${c2})`, food: items(food), shopping: items(shopping), activities: items(activities), tips: tips.split(';'), packing: packing.split(';') };
  });
  return out;
})();
/** Builds a guide for any place in PLACE_DATA (or any state), using its state's info. */
function autoGuide(dest) {
  const k = String(dest || '').toLowerCase().trim().replace(/\s*\(.*\)$/, '');
  if (!k) return null;
  const hit = PLACES.find(p => p.meta !== 'Guide available' && (p.v.toLowerCase() === k || p.alias.toLowerCase() === k))
    || PLACES.find(p => p.meta !== 'Guide available' && k.startsWith(p.v.toLowerCase() + ','));
  if (!hit) return null;
  const isState = hit.meta === 'State', state = isState ? hit.v : hit.meta, sg = STATE_GUIDES[state];
  if (!sg) return null;
  const name = hit.v;
  const nearby = PLACES.filter(p => p.meta === state && p.v !== name).slice(0, 8).map(p => [p.v, isState ? 'Popular place in ' + state : 'Also in ' + state]);
  const q = s => encodeURIComponent(s + ', ' + state);
  return {
    auto: true, mapState: state, name, state: isState ? 'India' : state, emoji: sg.emoji, grad: sg.grad,
    art: ({ '🏔️': 'mountain', '⛰️': 'mountain', '🌲': 'mountain', '🏞️': 'mountain', '🏰': 'palace', '🏖️': 'wave', '🏝️': 'wave', '🐠': 'wave', '🛕': 'temple', '☸️': 'temple', '🕌': 'temple', '⛪': 'temple', '🏯': 'temple', '🏛️': 'palace', '🍃': 'tea', '🌿': 'tea', '🌳': 'tea', '🌾': 'tea', '🌴': 'boat', '🦁': 'camel' })[sg.emoji] || 'train',
    tagline: isState ? `Explore the best of ${state}.` : `Your quick guide to ${name}, ${state}.`,
    attractions: [['Top sights in ' + name, 'See the most-visited spots on the map'], ...nearby],
    food: sg.food,
    restaurants: [['Top-rated restaurants in ' + name, 'Ratings and reviews on Google Maps'], ['Local thali / regional meals', 'Ask locals for the best family-run place'], ['Cafés & street food', 'Busy stalls are usually fresh']],
    shopping: sg.shopping, activities: sg.activities, tips: sg.tips, packing: sg.packing,
    maps: { sights: 'https://www.google.com/maps/search/?api=1&query=tourist+attractions+in+' + q(name), food: 'https://www.google.com/maps/search/?api=1&query=restaurants+in+' + q(name), stay: 'https://www.google.com/maps/search/?api=1&query=hotels+in+' + q(name) }
  };
}

/* =============================================================================
   NEARBY — famous places within 30 km of the destination, live from
   OpenStreetMap (Overpass API, free, no key). Location from Open-Meteo
   geocoding. Cached per destination for 7 days.
   ============================================================================= */
const Nearby = {
  KEY: 'envelora.v1.nearby',
  TYPES: [['historic', /^(fort|castle)$/, '🏰', 'Fort', 30], ['historic', /^palace$/, '🏯', 'Palace', 30], ['natural', /^beach$/, '🏖️', 'Beach', 30],
    ['natural', /^waterfall$/, '💧', 'Waterfall', 30], ['natural', /^peak$/, '⛰️', 'Peak', 10], ['natural', /^cave_entrance$/, '🕳️', 'Cave', 15],
    ['water', /^lake$/, '🏞️', 'Lake', 15], ['historic', /^(monument|memorial|ruins|archaeological_site)$/, '🏛️', 'Heritage', 20],
    ['amenity', /^place_of_worship$/, '🛕', 'Temple, church or shrine', 10], ['tourism', /^museum$/, '🖼️', 'Museum', 15], ['tourism', /^viewpoint$/, '🌄', 'Viewpoint', 12],
    ['leisure', /^nature_reserve$/, '🌳', 'Nature reserve', 15], ['tourism', /^(zoo|theme_park)$/, '🎡', 'Park', 10], ['tourism', /^attraction$/, '📍', 'Attraction', 12]],
  cache() { return Store.get(this.KEY) || {}; },
  ENDPOINTS: ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter', 'https://overpass.private.coffee/api/interpreter'],
  async getJSON(url, opt = {}, ms = 20000) {
    const ac = new AbortController(), tm = setTimeout(() => ac.abort(), ms);
    try { const r = await fetch(url, Object.assign({ signal: ac.signal }, opt)); if (!r.ok) throw new Error('http ' + r.status); return await r.json(); } finally { clearTimeout(tm); }
  },
  /** where the destination is: Open-Meteo first, then OpenStreetMap search for smaller places */
  async locate(name) {
    try { const g = await this.getJSON('https://geocoding-api.open-meteo.com/v1/search?count=1&language=en&countryCode=IN&name=' + encodeURIComponent(name), {}, 9000); if (g.results && g.results.length) return [g.results[0].latitude, g.results[0].longitude]; } catch (e) { }
    const n = await this.getJSON('https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=in&q=' + encodeURIComponent(name), { headers: { 'Accept-Language': 'en' } }, 9000);
    if (n && n[0]) return [+n[0].lat, +n[0].lon];
    throw new Error('nogeo');
  },
  /** famous places from OpenStreetMap around a point; tries the next server if one is busy */
  async osm(la, lo, radius) {
    const A = `(around:${radius},${la},${lo})["name"]`;
    const q = `[out:json][timeout:20];(nwr${A}["historic"~"^(fort|castle|palace|monument|ruins|archaeological_site)$"];nwr${A}["natural"~"^(beach|waterfall|peak|cave_entrance)$"];nwr${A}["water"="lake"]["wikidata"];nwr${A}["tourism"~"^(attraction|viewpoint|museum|zoo|theme_park)$"];nwr${A}["leisure"="nature_reserve"];nwr${A}["amenity"="place_of_worship"]["wikidata"];);out center tags 400;`;
    let j = null;
    for (const ep of this.ENDPOINTS) { try { j = await this.getJSON(ep, { method: 'POST', body: 'data=' + encodeURIComponent(q) }, 22000); break; } catch (e) { } }
    if (!j) return null;                                        // every server failed (not the same as "nothing there")
    return (j.elements || []).map(e => {
      const t = e.tags || {}, nm = t['name:en'] || t.name, p = e.center || e;
      const ty = this.TYPES.find(([k, re]) => re.test(t[k] || ''));
      if (!ty || !nm || !p.lat) return null;
      const km = this.dist(la, lo, p.lat, p.lon), fame = (t.wikidata ? 40 : 0) + (t.wikipedia ? 30 : 0) + (t.tourism ? 8 : 0);
      return { n: nm, ic: ty[2], type: ty[3], km: Math.round(km * 10) / 10, score: fame + ty[4] - km };
    }).filter(Boolean);
  },
  /** places with a Wikipedia article near the point (another source of well-known places) */
  async wiki(la, lo) {
    const skip = /\b(railway|station|junction|school|college|university|institute|hospital|district|tehsil|taluk|block|constituency|airport|bank|road|highway|village|panchayat|municipal|corporation|ward|division|police|court|office|company|limited|stadium|bus stand|list of)\b/i;
    try {
      const j = await this.getJSON(`https://en.wikipedia.org/w/api.php?action=query&list=geosearch&gscoord=${la}|${lo}&gsradius=10000&gslimit=40&format=json&origin=*`, {}, 12000);
      return ((j.query && j.query.geosearch) || []).filter(x => !skip.test(x.title)).map(x => ({ n: x.title.replace(/\s*\(.*\)$/, ''), ic: '📍', type: 'Well-known place', km: Math.round(x.dist / 100) / 10, score: 25 - x.dist / 1000 }));
    } catch (e) { return null; }
  },
  async find(dest) {
    const name = String(dest).replace(/\s*\(.*\)$/, '').split(',')[0].trim(), key = name.toLowerCase();
    const c = this.cache(); if (c[key] && c[key].list && c[key].list.length && Date.now() - c[key].at < 7 * 864e5) return c[key].list;
    const [la, lo] = await this.locate(name);
    let osm = await this.osm(la, lo, 30000);
    if (osm && osm.length < 4) { const far = await this.osm(la, lo, 70000); if (far) osm = osm.concat(far); }   // small towns: look a little wider
    const wk = !osm || osm.length < 6 ? await this.wiki(la, lo) : [];
    if (!osm && !wk) throw new Error('net');                     // could not reach any source: say so, don't claim there is nothing
    const seen = new Set(), list = [...(osm || []), ...(wk || [])]
      .filter(x => x.n && !seen.has(x.n.toLowerCase()) && seen.add(x.n.toLowerCase()) && x.n.toLowerCase() !== key)
      .sort((a, b) => b.score - a.score).slice(0, 14);
    if (list.length) { c[key] = { at: Date.now(), list }; Store.set(this.KEY, c); }   // never remember an empty answer
    return list;
  },
  dist(a, b, c, d) { const R = 6371, r = Math.PI / 180, x = Math.sin((c - a) * r / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin((d - b) * r / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(x)); }
};
