// Fieldmark collectible index: categories and the starter checklist in each.
// Each item: [name, hint shown while it's still a "?"].
// Anything found that isn't on a list still counts and is added to its category.
const CATEGORIES = [
  { key: "dogs", name: "Dogs", icon: "dog", unit: "breeds", items: [
    ["Border collie", "Black and white herder"], ["Kelpie", "Red or black worker"],
    ["Blue heeler", "Speckled cattle dog"], ["Staffy", "Stocky and smiley"],
    ["Labrador", "Everyone's best mate"], ["Golden retriever", "Long golden coat"],
    ["Cavoodle", "Curly little teddy"], ["French bulldog", "Bat ears, flat face"],
    ["Jack Russell", "Small, white, bouncy"], ["Beagle", "Floppy ears, big nose"],
    ["Greyhound", "Built for speed"], ["Dachshund", "Long body, short legs"],
    ["German shepherd", "Tall, alert ears"], ["Pug", "Curly tail, wrinkly face"],
    ["Dalmatian", "Spotted coat"], ["Dingo", "Wild, sandy coat"]
  ]},
  { key: "birds", name: "Birds", icon: "bird", unit: "species", items: [
    ["Laughing kookaburra", "Laughs at dawn"], ["Rainbow lorikeet", "Every colour at once"],
    ["Sulphur-crested cockatoo", "Loud, with a yellow crest"], ["Galah", "Pink and grey"],
    ["Australian magpie", "Swoops in spring"], ["Australian white ibis", "Bin raider"],
    ["Pelican", "Huge beak pouch"], ["Noisy miner", "Grey, yellow eye patch"],
    ["Superb fairywren", "Tiny and bright blue"], ["Willie wagtail", "Tail never stops"],
    ["Black swan", "Black with a red beak"], ["Tawny frogmouth", "Looks like a branch"],
    ["Emu", "Too big to fly"], ["Wedge-tailed eagle", "Biggest raptor here"],
    ["Brush turkey", "Mound builder"], ["Crested pigeon", "Punk hairdo"],
    ["Silver gull", "Chip thief"], ["Masked lapwing", "Yellow face, spurs"],
    ["Pied butcherbird", "Sings like a flute"], ["Osprey", "Fishing hawk"]
  ]},
  { key: "marsupials", name: "Marsupials", icon: "koala", unit: "species", items: [
    ["Koala", "Sleeps in gum trees"], ["Eastern grey kangaroo", "Big grey hopper"],
    ["Red kangaroo", "Biggest of them all"], ["Wallaby", "Small hopper"],
    ["Wombat", "Square poo"], ["Common brushtail possum", "Bushy tail, on your roof"],
    ["Ringtail possum", "Curly tail"], ["Sugar glider", "Glides between trees"],
    ["Quokka", "Always smiling"], ["Tasmanian devil", "Loud and black"],
    ["Bandicoot", "Pointy nose, digs holes"], ["Echidna", "Spiky ant eater"]
  ]},
  { key: "reptiles", name: "Reptiles", icon: "lizard", unit: "species", items: [
    ["Eastern water dragon", "Sunbakes by creeks"], ["Lace monitor", "Big tree climber"],
    ["Blue-tongue lizard", "Shows its tongue"], ["Bearded dragon", "Spiky beard"],
    ["Carpet python", "Patterned climber"], ["Red-bellied black snake", "Shiny black, red belly"],
    ["Saltwater crocodile", "Don't swim here"], ["Shingleback", "Stumpy tail"],
    ["Frilled lizard", "Neck frill"], ["Gecko", "Chirps on walls"]
  ]},
  { key: "sea", name: "Sea life", icon: "fish", unit: "species", items: [
    ["Humpback whale", "Breaches in winter"], ["Bottlenose dolphin", "Surfs the waves"],
    ["Green sea turtle", "Grazes seagrass"], ["Loggerhead turtle", "Big head"],
    ["Manta ray", "Underwater wings"], ["Australian fur seal", "Lazes on rocks"],
    ["Clownfish", "Lives in anemones"], ["Blue groper", "Friendly and blue"],
    ["Octopus", "Eight clever arms"], ["Reef shark", "Black or white tip"],
    ["Dugong", "Sea cow"], ["Jellyfish", "Look, don't touch"]
  ]},
  { key: "cats", name: "Cats", icon: "cat", unit: "breeds", items: [
    ["Domestic shorthair", "Your everyday cat"], ["Ragdoll", "Floppy and blue-eyed"],
    ["British shorthair", "Round and grey"], ["Siamese", "Dark points, loud"],
    ["Maine coon", "Huge and fluffy"], ["Bengal", "Leopard spots"],
    ["Sphynx", "No fur at all"], ["Persian", "Flat face, long coat"]
  ]},
  { key: "frogs", name: "Frogs", icon: "frog", unit: "species", items: [
    ["Green tree frog", "Fat and green"], ["Cane toad", "Warty pest"],
    ["Striped marsh frog", "Goes 'tok'"], ["Peron's tree frog", "Cackles at night"],
    ["Red-eyed tree frog", "Red eyes"], ["Banjo frog", "Goes 'bonk'"]
  ]},
  { key: "insects", name: "Insects", icon: "bug", unit: "species", items: [
    ["Ulysses butterfly", "Electric blue"], ["Monarch butterfly", "Orange and black"],
    ["Christmas beetle", "Shiny gold, summer"], ["Green grocer cicada", "Loudest in summer"],
    ["Praying mantis", "Folded arms"], ["Huntsman spider", "Big, flat, harmless"],
    ["Ladybird", "Red with spots"], ["Dragonfly", "Hovers over water"],
    ["Blue-banded bee", "Stripes of blue"], ["Stick insect", "Looks like a twig"],
    ["Bull ant", "Big bite"], ["Firefly", "Glows at night"]
  ]},
  { key: "other", name: "Other", icon: "sun", unit: "species", items: [] }
];
