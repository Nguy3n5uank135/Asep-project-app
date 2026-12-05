// Hobby generator: builds a list of 10,000+ distinct, sensible hobbies from
// real activity families (instruments x genres, art subjects x techniques,
// topics x activities, languages x methods, sports x formats, ...).
// The list is created once, lazily, and a random entry is picked on every spin.

const list = (s: string) => s.split("|").map((x) => x.trim()).filter(Boolean);
const an = (noun: string) => (/^[aeiou]/i.test(noun) ? `an ${noun}` : `a ${noun}`);

const instruments = list(
  "piano|guitar|ukulele|violin|cello|flute|clarinet|saxophone|trumpet|trombone|drums|bass guitar|harp|banjo|mandolin|accordion|harmonica|recorder|oboe|bassoon|tuba|french horn|xylophone|keyboard|synthesizer|cajon|djembe|bongos|steel drum|viola|double bass|piccolo|kalimba|didgeridoo|bagpipes|panpipes|melodica|glockenspiel|marimba|tambourine|electric guitar|classical guitar|organ|sitar|erhu|koto|oud|bouzouki|zither|dulcimer|tin whistle|ocarina|cornet|euphonium|timpani|vibraphone|handpan|lute|balalaika|shamisen|pipa|tabla|congas|maracas|theremin|steelpan|autoharp|concertina|fiddle|bugle",
);
const genres = list(
  "jazz|blues|rock|pop|folk|classical|country|reggae|funk|bossa nova|lo-fi|swing|ragtime|gospel|film-score|video-game-music|Celtic|flamenco|waltz|march|ballad|soul|indie|acoustic|ambient",
);

const subjects = list(
  "lighthouse|dragon|mushroom|castle|robot|owl|bicycle|sunflower|teapot|rocket|fox|whale|treehouse|windmill|butterfly|volcano|submarine|hot air balloon|cactus|lantern|octopus|unicorn|phoenix|snowman|pirate ship|waterfall|mountain|cottage|train|dinosaur|jellyfish|hummingbird|peacock|kite|camera|guitar|violin|clock tower|bridge|forest|desert island|city skyline|sailboat|rainbow|moon|comet|planet|astronaut|knight|wizard|mermaid|elephant|giraffe|penguin|panda|tiger|seahorse|dolphin|turtle|frog|hedgehog|squirrel|rabbit|deer|wolf|eagle|parrot|flamingo|swan|bee|ladybug|dragonfly|snail|crab|starfish|palm tree|pine tree|oak tree|cherry blossom|rose|tulip|daisy|pumpkin|apple|pineapple|strawberry|cupcake|ice cream cone|pizza slice|sushi roll|teddy bear|doll house|music box|treasure chest|compass|globe|telescope|microscope|backpack|school bus|race car|airplane|helicopter|tractor|cable car|ferry|igloo|pyramid|temple|pagoda|farmhouse|market stall|street lamp|park bench|fountain|robot dog|spaceship|alien|monster|fairy|gnome|scarecrow|totem pole|snowflake|seashell|feather|leaf|acorn|pinecone|mitten|scarf|hat|shoe|umbrella|lamp|chair|bookshelf|window|door|key|candle|vase|bowl|mask",
);
const methods: ((s: string) => string)[] = [
  (s) => `Draw ${an(s)} with charcoal`,
  (s) => `Paint ${an(s)} in watercolor`,
  (s) => `Sketch ${an(s)} with a pencil`,
  (s) => `Paint ${an(s)} with acrylics`,
  (s) => `Draw ${an(s)} with ink pens`,
  (s) => `Model ${an(s)} out of clay`,
  (s) => `Make a paper collage of ${an(s)}`,
  (s) => `Draw ${an(s)} with oil pastels`,
  (s) => `Draw ${an(s)} in pixel art`,
  (s) => `Create a digital drawing of ${an(s)}`,
  (s) => `Carve ${an(s)} out of soap`,
  (s) => `Build ${an(s)} out of cardboard`,
  (s) => `Embroider ${an(s)}`,
  (s) => `Make a mosaic of ${an(s)}`,
  (s) => `Print ${an(s)} with a linocut stamp`,
  (s) => `Crochet ${an(s)}`,
  (s) => `Fold ${an(s)} from paper`,
  (s) => `Paint ${an(s)} on a canvas tote bag`,
  (s) => `Photograph ${an(s)}`,
  (s) => `Make a stop-motion film about ${an(s)}`,
  (s) => `Write a comic strip about ${an(s)}`,
  (s) => `Design a logo featuring ${an(s)}`,
  (s) => `Paint ${an(s)} on a smooth rock`,
  (s) => `Draw ${an(s)} with colored markers`,
  (s) => `Draw ${an(s)} in a cartoon style`,
  (s) => `Design a sticker of ${an(s)}`,
  (s) => `Create a 3D model of ${an(s)}`,
  (s) => `Make a pop-up card with ${an(s)}`,
  (s) => `Build ${an(s)} with LEGO bricks`,
  (s) => `Draw ${an(s)} with chalk on the pavement`,
  (s) => `Make a shadow puppet of ${an(s)}`,
  (s) => `Knit ${an(s)}`,
  (s) => `Whittle ${an(s)} from soft wood`,
  (s) => `Sew a felt ${s}`,
];

const topics = list(
  "volcanoes|stars and galaxies|bees|robots|dinosaurs|ancient Egypt|ancient Rome|the Vikings|space travel|the ocean|coral reefs|rainforests|weather|earthquakes|rocks and minerals|insects|birds|butterflies|trees|mushrooms|wildflowers|the human body|the brain|sleep|chemistry|magnets|electricity|renewable energy|recycling|climate|inventions|bridges|skyscrapers|trains|airplanes|submarines|cars|bicycles|medieval castles|knights|pirates|explorers|mountains|deserts|rivers|glaciers|caves|islands|the Arctic|Antarctica|penguins|sharks|whales|wolves|big cats|reptiles|frogs|spiders|elephants|horses|dogs|cats|farm life|gardening|cooking science|nutrition|first aid|chess history|board games|puzzles|magic tricks|circus arts|theater history|film making|animation|comic books|manga|fairy tales|mythology|Greek gods|Norse myths|Japanese culture|Indian culture|African history|Latin America|Australia|the Olympics|football history|basketball|tennis|music history|jazz|opera|hip hop|world instruments|dance styles|fashion history|architecture|famous painters|sculpture|photography|typography|map making|flags|coins|stamps|trading cards|languages|sign language|codes and ciphers|cryptography|math puzzles|geometry|origami math|probability|statistics|coding|artificial intelligence|video game design|3D printing|drones|electronics|radio|astronomy|telescopes|the Moon|Mars|black holes|time zones|calendars|clocks|detectives|mysteries|spies|famous scientists|women in science|young inventors|volunteering|kindness|friendship|teamwork|public speaking|debate|journalism|podcasts|photography tricks|urban legends|local history|your family tree|your town's history|street art|graffiti art|pottery|weaving|woodworking|metal work|bookbinding|calligraphy|candle making|soap making|paper making|beekeeping|composting|birdwatching|stargazing|hiking trails|camping skills|survival skills|knots|navigation|sailing|fishing|kayaking|skateboarding|surfing|rock climbing|yoga|meditation|martial arts|juggling|unicycles|kites|model rockets|model trains|miniatures|dollhouses|puppets|masks|costumes",
);
const topicActivities: ((t: string) => string)[] = [
  (t) => `Read books about ${t}`,
  (t) => `Keep a journal about ${t}`,
  (t) => `Make a poster about ${t}`,
  (t) => `Start a podcast about ${t}`,
  (t) => `Make a short documentary about ${t}`,
  (t) => `Build a model related to ${t}`,
  (t) => `Do experiments or projects about ${t}`,
  (t) => `Start a collection about ${t}`,
  (t) => `Write a quiz about ${t}`,
  (t) => `Teach a mini-lesson on ${t}`,
  (t) => `Visit a museum or place to learn about ${t}`,
  (t) => `Start a discussion group about ${t}`,
  (t) => `Design a board game about ${t}`,
  (t) => `Write a song about ${t}`,
];

const writingGenres = list(
  "mystery|comedy|fantasy|science-fiction|spooky|adventure|historical|detective|fairy-tale|superhero|animal|space|pirate|time-travel|school-life|sports|friendship|nature|travel|dystopian|magical|funny|inspiring|sad|dramatic|silly|rhyming|futuristic|medieval|underwater|jungle|robot|dream|ghost|wizard|spy|western|mythical|heroic|cozy",
);
const writingForms = list(
  "poem|short story|diary|letter|play|comic script|song lyric|blog post|screenplay|radio drama|riddle collection|newsletter|story chapter|speech|monologue|haiku set|fable|dialogue|book review|news article",
);

const languages = list(
  "Spanish|French|German|Italian|Portuguese|Japanese|Korean|Mandarin|Cantonese|Arabic|Hindi|Bengali|Urdu|Russian|Polish|Czech|Slovak|Hungarian|Greek|Turkish|Persian|Hebrew|Swahili|Zulu|Yoruba|Amharic|Dutch|Swedish|Norwegian|Danish|Finnish|Icelandic|Irish Gaelic|Scottish Gaelic|Welsh|Latin|Esperanto|Vietnamese|Thai|Indonesian|Malay|Tagalog|American Sign Language|British Sign Language|Maori|Hawaiian|Catalan|Basque|Romanian|Bulgarian|Serbian|Croatian|Ukrainian|Lithuanian|Latvian|Estonian|Nepali|Tamil|Telugu|Punjabi|Mongolian|Kazakh|Georgian|Armenian|Afrikaans|Quechua|Navajo|Sanskrit|Ancient Greek|Klingon|Lao|Khmer|Burmese|Sinhala|Malayalam|Marathi|Gujarati|Somali|Haitian Creole|Yiddish|Luxembourgish",
);
const languageMethods: ((l: string) => string)[] = [
  (l) => `Learn ${l}`,
  (l) => `Learn ${l} through songs`,
  (l) => `Learn ${l} by watching films`,
  (l) => `Find a pen pal and practise ${l}`,
  (l) => `Learn ${l} by cooking traditional recipes`,
  (l) => `Learn to count and greet people in ${l}`,
  (l) => `Read children's stories in ${l}`,
  (l) => `Learn ${l} with flashcards`,
  (l) => `Learn ${l} through games`,
];

const sports = list(
  "football|basketball|volleyball|tennis|table tennis|badminton|swimming|athletics|cross-country running|sprinting|hurdles|long jump|high jump|pole vault|javelin|discus|shot put|gymnastics|rhythmic gymnastics|trampolining|diving|water polo|rowing|canoeing|kayaking|sailing|surfing|bodyboarding|paddleboarding|skateboarding|rollerblading|ice skating|figure skating|ice hockey|field hockey|handball|rugby|American football|baseball|softball|cricket|golf|mini golf|archery|fencing|judo|karate|taekwondo|boxing|wrestling|aikido|kung fu|cycling|BMX|mountain biking|rock climbing|bouldering|orienteering|hiking|skiing|snowboarding|cross-country skiing|curling|lacrosse|netball|dodgeball|ultimate frisbee|disc golf|bowling|squash|pickleball|sepak takraw|parkour|cheerleading|dance sport|tag rugby|korfball|petanque|horse riding|triathlon|slacklining|speed climbing|snorkeling|crossfit for teens",
);
const sportFormats: ((s: string) => string)[] = [
  (s) => `Try ${s} with friends`,
  (s) => `Train for a ${s} competition`,
  (s) => `Learn the basics of ${s}`,
  (s) => `Coach younger kids in ${s}`,
  (s) => `Study the history of ${s}`,
  (s) => `Practise ${s} every morning`,
  (s) => `Organise a friendly ${s} event at school`,
  (s) => `Learn the rules of ${s} and become a referee`,
];

const cuisines = list(
  "Italian|Mexican|Japanese|Indian|Thai|Chinese|French|Greek|Turkish|Lebanese|Moroccan|Ethiopian|Korean|Vietnamese|Spanish|Brazilian|Peruvian|Caribbean|Nigerian|Ghanaian|Polish|German|Hungarian|Swedish|British|Irish|American|Cajun|Filipino|Indonesian|Malaysian|Pakistani|Bangladeshi|Sri Lankan|Persian|Georgian|Russian|Ukrainian|Argentinian|Colombian|Cuban|Portuguese|Egyptian|Israeli|Tunisian|South African|Australian|Hawaiian|Nepalese|Mongolian",
);
const cuisineActivities: ((c: string) => string)[] = [
  (c) => `Cook a ${c} meal for your family`,
  (c) => `Explore ${c} street food recipes`,
  (c) => `Learn the history of ${c} cuisine`,
  (c) => `Host a ${c} dinner night with friends`,
  (c) => `Make a ${c} dessert`,
  (c) => `Create your own ${c} recipe book`,
];
const dishes = list(
  "Bake sourdough bread|Bake cinnamon rolls|Bake chocolate chip cookies|Bake macarons|Bake a layered birthday cake|Make homemade pasta|Make dumplings from scratch|Roll your own sushi|Make fresh spring rolls|Cook a vegetable curry|Make a perfect omelette|Make pancakes in fun shapes|Bake banana bread|Make homemade pizza|Make smoothie bowls|Make homemade ice cream|Brew herbal tea blends|Make your own granola|Pickle vegetables|Ferment your own kimchi|Grow and cook with fresh herbs|Make jam from fresh fruit|Make hummus with different flavors|Make tortillas from scratch|Bake pretzels|Bake scones|Decorate cupcakes|Make chocolate truffles|Make energy balls|Cook a three-course meal|Make soup from garden vegetables|Make bread rolls|Make your own pasta sauce|Bake apple pie|Bake croissants|Make pierogi|Make falafel|Make samosas|Make naan bread|Make ramen from scratch|Make fruit leather|Make popcorn flavors|Cook breakfast for the whole family|Learn knife skills safely|Learn to plate food like a chef|Organise a bake sale",
);

const animals = list(
  "owls|bees|butterflies|ducks|frogs|hedgehogs|squirrels|foxes|deer|rabbits|bats|ants|spiders|ladybugs|snails|dragonflies|swans|herons|hawks|robins|sparrows|crows|pigeons|penguins|seals|otters|beavers|badgers|dolphins|whales|turtles|lizards|snakes|horses|goats|sheep|chickens|pigs|cows|llamas|parrots|hummingbirds|woodpeckers|moths|crickets|beetles|crabs|starfish|jellyfish|salmon|koi fish|sharks|meerkats|lemurs|pandas|koalas|kangaroos|giraffes|zebras|elephants",
);
const animalActivities: ((a: string) => string)[] = [
  (a) => `Study how ${a} live`,
  (a) => `Photograph ${a} in nature`,
  (a) => `Keep a nature diary about ${a}`,
  (a) => `Build something that helps ${a}`,
  (a) => `Make a fact file about ${a}`,
];

const codeLangs = list(
  "Python|JavaScript|Scratch|Java|C#|Lua|Ruby|Swift|Kotlin|Go|Rust|TypeScript|C++|PHP|Dart|Processing|Logo|Haskell|Racket|Elixir|Scheme|Perl|R|Julia|Pascal",
);
const codeProjects = list(
  "calculator|quiz game|to-do list|drawing app|maze game|weather checker|text adventure|music player|snake game|flashcard app|trivia bot|countdown timer|password generator|tic-tac-toe game|pong game|dice roller|story generator|pixel art editor|memory card game|chatbot",
);

const boardGames = list(
  "chess|checkers|backgammon|Go|Scrabble|Monopoly|Catan|Carcassonne|Ticket to Ride|Pandemic|Dominion|Azul|Splendor|Codenames|Dixit|Uno|poker|bridge|rummy|mahjong|dominoes|Connect Four|Battleship|Clue|Risk|Othello|Mancala|Jenga|Sorry|Cluedo|Trivial Pursuit|Pictionary|Taboo|Bananagrams|Rummikub|Qwirkle|Sushi Go|Exploding Kittens|Wingspan|Kingdomino|Love Letter|Hive|Blokus|Yahtzee|Cribbage|Hearts|Spades|Gin Rummy|Shogi|Xiangqi|Nine Men's Morris|Hnefatafl|Tangram puzzles|Sudoku|crosswords|logic puzzles|escape-room puzzles|jigsaw puzzles|Rubik's cube|word searches|riddles",
);
const gameActivities: ((g: string) => string)[] = [
  (g) => `Learn to play ${g}`,
  (g) => `Host a ${g} tournament`,
  (g) => `Teach ${g} to a friend`,
  (g) => `Invent your own variant of ${g}`,
];

const misc = list(
  "Juggle three balls|Learn to solve a Rubik's cube|Learn magic card tricks|Practise calligraphy|Learn to whistle songs|Keep a dream journal|Write letters to a pen pal|Start a book club|Learn to touch type|Learn to tie 10 useful knots|Learn basic first aid|Make friendship bracelets|Make your own comic book|Plant a vegetable garden|Grow herbs on a windowsill|Build a birdhouse|Repair old bicycles|Learn to skateboard|Learn to juggle with scarves|Learn to unicycle|Make a time capsule|Build a terrarium|Make your own board game|Learn to beatbox|Start a school newspaper|Make a school radio show|Organise a clothes swap|Organise a beach or park clean-up|Learn to code a website|Make a stop-motion movie|Edit videos|Make a short film with friends|Learn sign language basics|Make candles|Make your own soap|Make homemade slime|Build a marble run|Fly a kite|Build model rockets|Build a model railway|Make a paper airplane fleet|Do a daily gratitude list|Try mindful breathing|Do a morning stretch routine|Try tai chi|Learn to meditate|Start a walking club|Go stargazing with a star map|Spot constellations|Collect leaves and press them|Collect seashells|Collect postcards|Collect stamps|Collect coins|Start a rock collection|Learn embroidery|Learn to sew a tote bag|Learn to knit a scarf|Learn to crochet a hat|Make tie-dye shirts|Upcycle old clothes|Make your own jewelry|Make a scrapbook|Try bullet journaling|Learn hand lettering|Learn to draw manga|Learn to draw comics|Practise portrait drawing|Learn digital painting|Learn to animate flipbooks|Make a zine|Record a podcast|Learn to DJ|Compose your own song|Write a school musical|Join or start a choir|Learn to rap|Learn to beatmake|Perform stand-up comedy|Learn improv acting|Learn to tell stories out loud|Practise public speaking|Join a debate team|Learn ballroom dancing|Learn hip hop dancing|Learn folk dancing|Learn ballet|Learn tap dancing|Learn contemporary dance|Learn swing dancing|Learn street dance|Try geocaching|Go birdwatching|Try urban sketching|Try nature photography|Try night photography|Try photo walks|Try fishing|Learn to canoe|Learn to swim better|Learn to ride a horse|Learn to rock climb|Learn archery|Learn fencing|Learn to cook five dishes|Learn to budget your pocket money|Learn to make a robot|Learn to solder|Build a simple circuit|Build a radio|Program a robot|Build a weather station|Build a solar oven|Make a volcano model|Grow crystals|Make a lava lamp|Run chemistry demos safely with a teacher|Learn to identify clouds|Keep a weather diary|Learn to identify trees|Learn to identify birdsong|Learn about local plants|Start a wildlife camera project|Start a school garden|Learn to compost|Volunteer at an animal shelter|Volunteer at a care home|Tutor younger students|Teach a skill to a grandparent|Interview your grandparents about their lives|Trace your family tree|Learn your town's history|Make a map of your neighborhood|Learn to read maps|Learn to use a compass|Learn orienteering|Learn to navigate by the stars|Learn survival skills with an adult|Learn to build a campfire safely|Learn to pitch a tent|Learn to read a train timetable|Build a paper bridge strong enough to hold books|Build a cardboard arcade|Make a cardboard city|Build the tallest spaghetti tower|Build a Rube Goldberg machine|Build a catapult|Build a boat from recycled materials|Race homemade sailboats",
);

let cache: string[] | null = null;

export function getAllHobbies(): string[] {
  if (cache) return cache;
  const set = new Set<string>();
  for (const i of instruments) {
    set.add(`Learn to play the ${i}`);
    for (const g of genres) set.add(`Play the ${i} in a ${g} style`);
  }
  for (const s of subjects) for (const m of methods) set.add(m(s));
  for (const t of topics) for (const a of topicActivities) set.add(a(t));
  for (const g of writingGenres) for (const f of writingForms) set.add(`Write ${an(g)} ${f}`);
  for (const l of languages) for (const m of languageMethods) set.add(m(l));
  for (const s of sports) for (const f of sportFormats) set.add(f(s));
  for (const c of cuisines) for (const a of cuisineActivities) set.add(a(c));
  for (const d of dishes) set.add(d);
  for (const a of animals) for (const f of animalActivities) set.add(f(a));
  for (const l of codeLangs) for (const p of codeProjects) set.add(`Code ${an(p)} in ${l}`);
  for (const g of boardGames) for (const f of gameActivities) set.add(f(g));
  for (const m of misc) set.add(m);
  cache = Array.from(set);
  return cache;
}

export function getRandomHobby(exclude?: string): string {
  const all = getAllHobbies();
  let pick = all[Math.floor(Math.random() * all.length)];
  let guard = 0;
  while (exclude && pick === exclude && guard++ < 5) {
    pick = all[Math.floor(Math.random() * all.length)];
  }
  return pick;
}
