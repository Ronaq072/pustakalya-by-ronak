export interface FossilRecord {
  id: string;
  number: string;
  title: string;
  scientificName: string;
  era: string;
  age: string;
  diet: string;
  origin: string;
  sizeInfo: string;
  modelUrl: string;
  /** Normalized display height in meters in the Fossil Gallery */
  targetHeight: number;
  /** Whether this is the massive central hero specimen */
  isHero?: boolean;
  /** World-space pedestal center [x, z] inside the West Fossil Gallery */
  position: [number, number];
  /** Initial facing yaw in radians */
  facingY: number;
  /** Elevated plinth height in meters */
  pedestalH: number;
  /** Optional subtle bone-tint override only if needed (default preserves original PBR) */
  plinthSize: [number, number]; // [widthX, depthZ]
  description: string;
  facts: string[];
}

/**
 * West Fossil & Paleontology Gallery ("FOSSIL GALLERY by RONAK")
 * Hall spans x: [-49.8, -22.8], z: [-14.0, +14.0], ceiling height = 8.8 m.
 * Center Milestone at (-27.8, 0). Massive T-Rex Skeleton directly ahead at (-37.2, 0).
 * 9 diverse real prehistoric & modern animal skeleton GLBs arranged along the perimeter.
 */
export const FOSSILS_CATALOG: FossilRecord[] = [
  {
    id: 't-rex',
    number: '00',
    title: 'Tyrannosaurus rex',
    scientificName: 'Tyrannosaurus rex',
    era: 'Late Cretaceous',
    age: '68 – 66 million years ago',
    diet: 'Apex Carnivore',
    origin: 'Western North America (Hell Creek)',
    sizeInfo: 'Up to 12.3 m long · 4 m tall at hip',
    modelUrl: '/fossils/t-rex-fossil-skeleton.glb',
    targetHeight: 4.55,
    isHero: true,
    position: [-37.2, 0],
    facingY: Math.PI * 0.34,
    pedestalH: 0.48,
    plinthSize: [6.4, 4.6],
    description:
      'The undisputed centerpiece of the Fossil Gallery. Equipped with a massive 1.5-meter skull, bone-crushing serrated teeth, and a counterbalancing tail, Tyrannosaurus rex stood as one of the largest land predators ever to walk Earth before the end-Cretaceous extinction.',
    facts: [
      'Its bite force is estimated around 35,000–57,000 newtons—strong enough to shatter solid dinosaur bone.',
      'Large optic cavities granted forward-facing binocular vision sharper than most modern eagles.',
      'Hollow air-filled bones in its skull and spine reduced total weight to roughly 8–9 tonnes.',
      'More than 50 partial skeletons have been discovered, including famously complete specimens like Sue and Scotty.',
    ],
  },
  {
    id: 'triceratops',
    number: '01',
    title: 'Triceratops',
    scientificName: 'Triceratops horridus',
    era: 'Late Cretaceous',
    age: '68 – 66 million years ago',
    diet: 'Herbivore',
    origin: 'Western North America',
    sizeInfo: 'Up to 9 m long · 3 m tall',
    modelUrl: '/fossils/triceratops-skeleton.glb',
    targetHeight: 2.35,
    position: [-31.0, -9.8],
    facingY: Math.PI * 0.14,
    pedestalH: 0.62,
    plinthSize: [3.6, 2.5],
    description:
      'Instantaneously recognizable by its sweeping bony neck frill and three formidable horns, Triceratops lived side-by-side with Tyrannosaurus rex during the final chapter of the Mesozoic Era.',
    facts: [
      'Its skull alone could exceed 2.5 meters in length—nearly one-third of its entire body.',
      'The solid bony frill shielded the neck from predator bites and likely flushed with color for display.',
      'Rows of self-sharpening dental batteries sliced tough palms, cycads, and fibrous shrubs.',
      'Puncture marks on healed fossil skulls prove Triceratops actively fought both rivals and T. rex.',
    ],
  },
  {
    id: 'stegosaurus',
    number: '02',
    title: 'Stegosaurus',
    scientificName: 'Stegosaurus stenops',
    era: 'Late Jurassic',
    age: '155 – 150 million years ago',
    diet: 'Herbivore',
    origin: 'Morrison Formation, North America',
    sizeInfo: 'Up to 9 m long · 4 m tall',
    modelUrl: '/fossils/stegosaurus-skeleton.glb',
    targetHeight: 2.25,
    position: [-37.2, -9.9],
    facingY: 0,
    pedestalH: 0.62,
    plinthSize: [3.6, 2.5],
    description:
      'Adorned with seventeen alternating kite-shaped dorsal plates and a spiked tail weapon called a thagomizer, Stegosaurus roamed Jurassic floodplains roughly 80 million years before T. rex existed.',
    facts: [
      'More time separates Stegosaurus from T. rex than separates T. rex from modern humans.',
      'Its walnut-sized brain weighed barely 80 grams—one of the smallest brain-to-body ratios of any dinosaur.',
      'Blood-vessel grooves across its back plates suggest they helped regulate temperature and signal rivals.',
      'Four meter-long tail spikes served as formidable defensive weapons against Jurassic predators like Allosaurus.',
    ],
  },
  {
    id: 'woolly-mammoth',
    number: '03',
    title: 'Woolly Mammoth',
    scientificName: 'Mammuthus primigenius',
    era: 'Pleistocene (Ice Age)',
    age: '400,000 – 4,000 years ago',
    diet: 'Herbivore (Grazer)',
    origin: 'Siberia, Europe & North America',
    sizeInfo: 'Up to 3.4 m tall · 6 tonnes',
    modelUrl: '/fossils/woolly-mammoth-skeleton.glb',
    targetHeight: 2.55,
    position: [-43.4, -9.7],
    facingY: -Math.PI * 0.14,
    pedestalH: 0.62,
    plinthSize: [3.8, 2.6],
    description:
      'Built to conquer frozen Ice Age tundra, the Woolly Mammoth combined a towering domed skull, sweeping curved ivory tusks up to 4 meters long, and dense dual coats of insulating fur.',
    facts: [
      'Mammoths walked alongside early humans, who carved their likeness inside Ice Age caves and onto ivory.',
      'Growth rings inside mammoth tusks record seasons, migrations, droughts, and life milestones.',
      'The last surviving woolly mammoths lived on Siberia’s Wrangel Island until around 4,000 years ago.',
      'Their nearest living relative today is the Asian elephant, sharing over 99% of its genetic sequence.',
    ],
  },
  {
    id: 'saber-toothed-cat',
    number: '04',
    title: 'Saber-Toothed Cat',
    scientificName: 'Smilodon fatalis',
    era: 'Pleistocene (Ice Age)',
    age: '1.6 million – 10,000 years ago',
    diet: 'Hyper-Carnivore',
    origin: 'Americas (La Brea Tar Pits)',
    sizeInfo: 'Up to 1.8 m long · 280 kg',
    modelUrl: '/fossils/saber-toothed-cat-skeleton.glb',
    targetHeight: 1.85,
    position: [-46.1, -5.2],
    facingY: Math.PI * 0.32,
    pedestalH: 0.85,
    plinthSize: [3.1, 2.2],
    description:
      'With muscular bear-like forelimbs, a bobbed tail, and twin curved upper canines up to 28 centimeters long, Smilodon ambushed massive Ice Age bison, sloths, and juvenile mammoths.',
    facts: [
      'Its jaws opened to a staggering 120 degrees—nearly twice as wide as a modern African lion.',
      'Because the elongated fangs were relatively thin, Smilodon pinned prey firmly before delivering a precision bite.',
      'Thousands of complete skeletons were preserved in Los Angeles’s La Brea asphalt tar pits.',
      'Healed fractures in fossilized bones show injured Smilodon individuals were cared for by social groups.',
    ],
  },
  {
    id: 'whale',
    number: '05',
    title: 'Great Whale Skeleton',
    scientificName: 'Balaenoptera musculus (Cetacea)',
    era: 'Neogene – Present',
    age: '34 million years – Present',
    diet: 'Filter Feeder / Marine Giant',
    origin: 'Global Oceans',
    sizeInfo: 'Up to 30 m long (Blue Whale)',
    modelUrl: '/fossils/whale-skeleton.glb',
    targetHeight: 2.35,
    position: [-46.2, 0],
    facingY: Math.PI * 0.5,
    pedestalH: 0.72,
    plinthSize: [3.2, 4.4],
    description:
      'Whale skeletons reveal one of evolution’s grandest transformations: former four-legged land mammals that returned to the seas, stretching their ribs and vertebrae into Earth’s largest living architecture.',
    facts: [
      'Hidden deep inside every whale skeleton remain tiny floating vestigial hip bones inherited from land ancestors.',
      'Inside their flippers lie the exact same five-finger bone layout (phalanges) found in human hands.',
      'Flexible ribcages let deep-diving whales gently compress their lungs to avoid decompression injury.',
      'When a whale dies, its sunken skeleton supports entire deep-sea ecosystems for decades ("whale fall").',
    ],
  },
  {
    id: 'pterodactyl',
    number: '06',
    title: 'Pteranodon',
    scientificName: 'Pteranodon longiceps',
    era: 'Late Cretaceous',
    age: '86 – 84 million years ago',
    diet: 'Piscivore (Fish Eater)',
    origin: 'Western Interior Seaway, North America',
    sizeInfo: 'Wingspan up to 7 meters',
    modelUrl: '/fossils/pterodactyl-skeleton.glb',
    targetHeight: 2.05,
    position: [-46.1, 5.2],
    facingY: Math.PI * 0.68,
    pedestalH: 0.85,
    plinthSize: [3.1, 2.2],
    description:
      'Not a dinosaur but a soaring prehistoric reptile (pterosaur), Pteranodon glided effortlessly across warm Cretaceous seas on leathery wing membranes stretched from dramatically elongated fourth fingers.',
    facts: [
      'Despite a 7-meter wingspan, its hollow paper-thin bones weighed less than 25 kilograms total.',
      'A prominent rearward skull crest counterbalanced its toothless fishing beak during flight.',
      'Pterosaurs were the very first vertebrates in Earth’s history to evolve powered flapping flight.',
      'Instead of leaping off cliffs, researchers show they vaulted airborne using powerful forelimbs.',
    ],
  },
  {
    id: 'elephant',
    number: '07',
    title: 'Elephant Skeleton',
    scientificName: 'Loxodonta / Elephas',
    era: 'Cenozoic – Present',
    age: '5 million years – Present',
    diet: 'Herbivore',
    origin: 'India, Asia & Africa',
    sizeInfo: 'Up to 3.6 m tall · 6 tonnes',
    modelUrl: '/fossils/elephant-skeleton.glb',
    targetHeight: 2.45,
    position: [-43.4, 9.7],
    facingY: -Math.PI * 0.86,
    pedestalH: 0.62,
    plinthSize: [3.8, 2.6],
    description:
      'Remarkably, elephants walk permanently on tiptoe—supported by huge spring-like fatty heel cushions hidden beneath their bones. Their honeycomb-like skull reduces head weight while anchoring massive tusks and trunk muscles.',
    facts: [
      'Elephant tusks are actually enormously elongated upper incisor teeth that keep growing for life.',
      'Honeycomb air sinuses inside the cranium allow an enormous skull to remain surprisingly buoyant.',
      'A muscular trunk contains over 40,000 individual muscle fibers—yet not a single bone inside.',
      'Comparing elephant and mammoth skeletons reveals shared ancestry across India, Africa, and Eurasia.',
    ],
  },
  {
    id: 'giraffe',
    number: '08',
    title: 'Giraffe Skeleton',
    scientificName: 'Giraffa camelopardalis',
    era: 'Miocene – Present',
    age: '1 million years – Present',
    diet: 'Herbivore (Browser)',
    origin: 'Sub-Saharan Savannas',
    sizeInfo: 'Up to 5.5 m tall',
    modelUrl: '/fossils/giraffe-skeleton.glb',
    targetHeight: 2.95,
    position: [-37.2, 9.9],
    facingY: Math.PI,
    pedestalH: 0.56,
    plinthSize: [3.2, 2.5],
    description:
      'Towering above every living land mammal, the giraffe achieves its extraordinary vertical reach with the exact same number of neck vertebrae as a human or a tiny mouse: just seven.',
    facts: [
      'Each individual cervical neck vertebra can measure over 25 centimeters in length.',
      'Its heart weighs around 11 kilograms to pump blood straight up nearly two meters to the brain.',
      'The small horn-like ossicones atop its skull are permanently fused bone covered in fur.',
      'Specialized valves in its neck veins keep blood pressure balanced whenever it lowers its head to drink.',
    ],
  },
  {
    id: 'lion',
    number: '09',
    title: 'Lion Skeleton',
    scientificName: 'Panthera leo',
    era: 'Pleistocene – Present',
    age: '124,000 years – Present',
    diet: 'Apex Carnivore',
    origin: 'India (Gir) & Sub-Saharan Africa',
    sizeInfo: 'Up to 2.5 m long · 190–250 kg',
    modelUrl: '/fossils/lion-skeleton.glb',
    targetHeight: 1.9,
    position: [-31.0, 9.8],
    facingY: Math.PI * 0.86,
    pedestalH: 0.82,
    plinthSize: [3.2, 2.3],
    description:
      'A textbook blueprint of feline power: supple arching spine for explosive leaps, deeply anchored shoulder blades for massive forepaw strikes, and shearing carnassial teeth refined for an apex predator.',
    facts: [
      'India’s Gir Forest in Gujarat preserves the world’s last wild population of Asiatic lions.',
      'Floating collarbones (clavicles) let lions lengthen every running stride dramatically.',
      'Compare this modern lion skeleton with the ancient Smilodon skull to see how canines evolved differently.',
      'Retractable claws stay needle-sharp inside protective bone sheaths until needed for grip.',
    ],
  },
];
