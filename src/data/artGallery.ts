export interface ArtworkRecord {
  id: string;
  title: string;
  artist: string;
  year: string;
  origin: string;
  movement: string;
  medium: string;
  dimensions: string;
  location: string;
  imageUrl: string;
  aspect: number; // width / height (matched to real JPEG dimensions)
  meaning: string;
  facts: string[];
  placement: {
    x: number;
    y: number;
    z: number;
    rotationY: number;
    targetHeight: number;
  };
}

export const ART_GALLERY_WORKS: ArtworkRecord[] = [
  // NORTH FEATURE WALL (directly ahead on entry, z = -44.72)
  {
    id: 'mona_lisa',
    title: 'Mona Lisa',
    artist: 'Leonardo da Vinci',
    year: 'c. 1503–1519',
    origin: 'Florence, Italy',
    movement: 'High Renaissance',
    medium: 'Oil on poplar wood panel',
    dimensions: '77 × 53 cm (30 × 21 in)',
    location: 'Louvre Museum, Paris',
    imageUrl: '/art/mona_lisa.jpg',
    aspect: 0.67,
    meaning:
      'Believed to portray Lisa Gherardini, the wife of a Florentine silk merchant, the painting celebrates quiet human mystery. Using soft sfumato shading around the eyes and lips, Leonardo created an expression that shifts gently from calm to enigmatic depending on where the viewer looks.',
    facts: [
      'Leonardo carried the painting with him across Italy and France for over 15 years, refining it until his final years.',
      'It became a global icon after being stolen from the Louvre in 1911 and recovered two years later in Florence.',
      'She sits behind a misty, imaginary landscape showing Leonardo’s fascination with geology, water, and aerial perspective.',
      'The painting is kept behind bulletproof, climate-controlled glass in Paris and attracts millions of visitors every year.',
    ],
    placement: { x: 0, y: 2.38, z: -44.72, rotationY: 0, targetHeight: 2.35 },
  },
  {
    id: 'pearl_earring',
    title: 'Girl with a Pearl Earring',
    artist: 'Johannes Vermeer',
    year: 'c. 1665',
    origin: 'Delft, Netherlands',
    movement: 'Dutch Golden Age',
    medium: 'Oil on canvas',
    dimensions: '44.5 × 39 cm (17.5 × 15 in)',
    location: 'Mauritshuis, The Hague',
    imageUrl: '/art/pearl_earring.jpg',
    aspect: 0.84,
    meaning:
      'Rather than a traditional portrait, this is a “tronie”—a study of an expressive head wearing imaginative dress. Turning back over her shoulder with parted lips and luminous eyes, the subject captures a fleeting instant of curiosity and human warmth.',
    facts: [
      'Often called the “Mona Lisa of the North,” the earring itself is painted with just two brisk brushstrokes of white lead pigment.',
      'Her vivid blue headscarf was painted using ultramarine derived from semi-precious lapis lazuli imported from Afghanistan.',
      'Modern optical studies suggest the earring may actually be polished silver or tin glass rather than a real pearl of that size.',
      'The dark, empty background isolates her face so the viewer feels an immediate one-on-one connection.',
    ],
    placement: { x: -4.8, y: 2.32, z: -44.72, rotationY: 0, targetHeight: 2.1 },
  },
  {
    id: 'creation_of_adam',
    title: 'The Creation of Adam',
    artist: 'Michelangelo Buonarroti',
    year: 'c. 1511–1512',
    origin: 'Vatican City, Rome',
    movement: 'High Renaissance',
    medium: 'Buon fresco on plaster',
    dimensions: '280 × 570 cm (110 × 224 in)',
    location: 'Sistine Chapel Ceiling, Vatican City',
    imageUrl: '/art/creation_of_adam.jpg',
    aspect: 2.2,
    meaning:
      'Painted high across the Sistine Chapel ceiling, the fresco depicts the biblical moment God gives life to Adam, the first human. The tiny charged gap between their outstretched fingertips symbolizes the spark of consciousness, creativity, and human potential.',
    facts: [
      'Michelangelo considered himself primarily a sculptor and painted the vast ceiling lying and bending backward on scaffolding.',
      'Many scholars note the crimson cloak swirling around God closely mirrors the anatomical cross-section of a human brain.',
      'The fresco was painted wet-on-wet (buon fresco), meaning Michelangelo had to finish each section before the lime plaster dried.',
      'It is one of the most reproduced and referenced visual compositions in the entire history of Western art.',
    ],
    placement: { x: 4.9, y: 2.35, z: -44.72, rotationY: 0, targetHeight: 1.68 },
  },

  // WEST WALL (left side walking in, x = -11.18, facing East +X)
  {
    id: 'starry_night',
    title: 'The Starry Night',
    artist: 'Vincent van Gogh',
    year: 'June 1889',
    origin: 'Saint-Rémy-de-Provence, France',
    movement: 'Post-Impressionism',
    medium: 'Oil on canvas',
    dimensions: '73.7 × 92.1 cm (29 × 36.2 in)',
    location: 'Museum of Modern Art, New York',
    imageUrl: '/art/starry_night.jpg',
    aspect: 1.25,
    meaning:
      'Painted from memory and the east-facing window of his room in Saint-Rémy, Van Gogh transformed an ordinary night sky into swirling currents of light, hope, and emotion. The towering dark cypress links earth and heaven while the glowing village sleeps peacefully below.',
    facts: [
      'Physicists discovered that the swirling eddies in the sky closely follow real mathematical patterns of fluid turbulence.',
      'The small church spire and village below were invented from Van Gogh’s memories of his homeland in the Netherlands.',
      'He completed the entire canvas in just a single day of intense creative energy, writing modestly that he thought it was a failure.',
      'Today it is one of the most beloved paintings of all time and has hung at MoMA in New York since 1941.',
    ],
    placement: { x: -11.18, y: 2.32, z: -26.8, rotationY: Math.PI / 2, targetHeight: 1.95 },
  },
  {
    id: 'great_wave',
    title: 'The Great Wave off Kanagawa',
    artist: 'Katsushika Hokusai',
    year: 'c. 1831',
    origin: 'Edo (Tokyo), Japan',
    movement: 'Ukiyo-e Woodblock Print',
    medium: 'Polychrome woodblock print (ink on paper)',
    dimensions: '25.7 × 37.9 cm (10.1 × 14.9 in)',
    location: 'Multiple museums (Met, British Museum, Tokyo)',
    imageUrl: '/art/great_wave.jpg',
    aspect: 1.49,
    meaning:
      'The first print in Hokusai’s celebrated series Thirty-Six Views of Mount Fuji contrasts nature’s overwhelming force with human fragility. While a colossal claw-like wave towers over three fragile fishing boats, distant Mount Fuji stands serene and unmoved on the horizon.',
    facts: [
      'Hokusai created this masterpiece when he was already around 70 years old.',
      'Its dramatic blue hues came from Prussian blue, a synthetic pigment newly imported to Japan from Europe via Dutch traders.',
      'Because it was printed from carved cherrywood blocks, roughly 5,000–8,000 original impressions were pulled, though only a few hundred survive.',
      'The wave inspired European artists from Monet and Van Gogh to composer Claude Debussy’s orchestral piece La Mer.',
    ],
    placement: { x: -11.18, y: 2.32, z: -31.8, rotationY: Math.PI / 2, targetHeight: 1.85 },
  },
  {
    id: 'water_lilies',
    title: 'Water Lilies (Nymphéas)',
    artist: 'Claude Monet',
    year: '1914–1926',
    origin: 'Giverny, France',
    movement: 'Impressionism',
    medium: 'Oil on canvas',
    dimensions: '200 × 425 cm (varies across series)',
    location: 'Musée de l’Orangerie, Paris & worldwide',
    imageUrl: '/art/water_lilies.jpg',
    aspect: 1.75,
    meaning:
      'Across nearly 250 canvases painted in his own garden pond at Giverny, Monet removed the horizon line completely. Sky, clouds, weeping willows, and floating blossoms dissolve together into shimmering reflections of light and stillness.',
    facts: [
      'Monet actually engineered and rerouted a small river branch on his property to build the lily pond and Japanese bridge he painted.',
      'During his later years he suffered from severe cataracts, which shifted the warm reds and deep blues visible in his late canvases.',
      'After World War I, Monet gifted giant curved mural panels of Water Lilies to France as a monument to peace and contemplation.',
      'The series laid crucial groundwork for 20th-century abstract expressionism by treating color and light as the sole subject.',
    ],
    placement: { x: -11.18, y: 2.32, z: -36.8, rotationY: Math.PI / 2, targetHeight: 1.75 },
  },
  {
    id: 'birth_of_venus',
    title: 'The Birth of Venus',
    artist: 'Sandro Botticelli',
    year: 'c. 1484–1486',
    origin: 'Florence, Italy',
    movement: 'Early Renaissance',
    medium: 'Tempera on canvas',
    dimensions: '172.5 × 278.5 cm (67.9 × 109.6 in)',
    location: 'Uffizi Gallery, Florence',
    imageUrl: '/art/birth_of_venus.jpg',
    aspect: 1.59,
    meaning:
      'Based on classical Greco-Roman myth, the painting imagines the goddess Venus arriving ashore upon a scallop shell, blown gently by the wind god Zephyr while spring greets her with a floral cloak. It celebrates beauty, renewal, and classical harmony.',
    facts: [
      'Botticelli chose lightweight canvas instead of wood panel, a relatively rare support in 15th-century Florence.',
      'He blended shimmering gold dust across the waves, shell rim, and Venus’s flowing hair.',
      'The composition deliberately prioritizes poetic grace and flowing lines over strict anatomical realism.',
      'Commissioned likely by a branch of the powerful Medici family, it hung privately for centuries before entering the Uffizi.',
    ],
    placement: { x: -11.18, y: 2.32, z: -41.4, rotationY: Math.PI / 2, targetHeight: 1.85 },
  },

  // EAST WALL (right side walking in, x = +11.18, facing West -X)
  {
    id: 'shakuntala',
    title: 'Shakuntala',
    artist: 'Raja Ravi Varma',
    year: '1870',
    origin: 'Kilimanoor, Kerala, India',
    movement: 'Indian Academic Realism',
    medium: 'Oil on canvas',
    dimensions: '90 × 55 cm (approx.)',
    location: 'Sri Chitra Art Gallery / Private Collections',
    imageUrl: '/art/shakuntala.jpg',
    aspect: 0.61,
    meaning:
      'Inspired by Kalidasa’s timeless Sanskrit play Abhijñānashākuntalam, Shakuntala pretends to remove a thorn from her foot solely so she can glance back toward King Dushyanta. Raja Ravi Varma united classical Indian storytelling with luminous European oil realism.',
    facts: [
      'Raja Ravi Varma was a pioneer who bridged traditional Indian iconography and academic oil painting techniques.',
      'He founded the Ravi Varma Press in 1894, bringing affordable lithograph prints of Indian epics and deities into millions of homes.',
      'Notice the delicate drapery of the saree and the quiet forest backdrop—both painted with deep sensitivity to Indian light and color.',
      'Shakuntala remains one of the most celebrated paintings in modern Indian art history.',
    ],
    placement: { x: 11.18, y: 2.32, z: -26.8, rotationY: -Math.PI / 2, targetHeight: 2.25 },
  },
  {
    id: 'bani_thani',
    title: 'Bani Thani',
    artist: 'Nihal Chand',
    year: 'c. 1750',
    origin: 'Kishangarh, Rajasthan, India',
    movement: 'Rajasthani Miniature (Kishangarh School)',
    medium: 'Opaque watercolor and gold on paper',
    dimensions: '48.8 × 36.6 cm',
    location: 'National Museum, New Delhi',
    imageUrl: '/art/bani_thani.jpg',
    aspect: 0.75,
    meaning:
      'Celebrated for her poised grace, arched eyebrows, lotus-petal eyes, and delicate hand holding two lotus buds, Bani Thani was a poetess and singer at the Kishangarh court. Her image became the spiritual emblem of Radha and the poetic elegance of Rajasthan.',
    facts: [
      'Because of her iconic poise and enigmatic smile, Bani Thani is affectionately called the “Indian Mona Lisa.”',
      'The name “Bani Thani” literally translates to “gracefully adorned” or “dressed up.”',
      'In 1973, the Government of India honored this painting by featuring it on a commemorative postage stamp.',
      'Kishangarh masters used squirrel-hair brushes only a few strands thick to achieve razor-fine gold jewelry and translucent veil details.',
    ],
    placement: { x: 11.18, y: 2.32, z: -31.8, rotationY: -Math.PI / 2, targetHeight: 2.15 },
  },
  {
    id: 'the_scream',
    title: 'The Scream',
    artist: 'Edvard Munch',
    year: '1893',
    origin: 'Oslo, Norway',
    movement: 'Expressionism',
    medium: 'Oil, tempera, and pastel on cardboard',
    dimensions: '91 × 73.5 cm (36 × 28.9 in)',
    location: 'National Museum, Oslo',
    imageUrl: '/art/the_scream.jpg',
    aspect: 0.81,
    meaning:
      'Walking beside a fjord under a blazing blood-red sunset, Munch felt overwhelmed by an eerie wave of existential anxiety passing through nature itself. The figure presses both hands to its ears not merely to scream, but to block out the scream of the world.',
    facts: [
      'Munch actually created four versions of The Scream—two in pastel and two in paint—between 1893 and 1910.',
      'Scientists believe the intense fiery red sky may have been inspired by vivid sunsets following the massive 1883 Krakatoa volcanic eruption.',
      'The painted versions were famously stolen in dramatic museum heists in 1994 and 2004, and both were later safely recovered.',
      'One pastel version sold at auction in 2012 for nearly $120 million, setting a world record at the time.',
    ],
    placement: { x: 11.18, y: 2.32, z: -36.8, rotationY: -Math.PI / 2, targetHeight: 2.1 },
  },
  {
    id: 'las_meninas',
    title: 'Las Meninas',
    artist: 'Diego Velázquez',
    year: '1656',
    origin: 'Madrid, Spain',
    movement: 'Spanish Baroque',
    medium: 'Oil on canvas',
    dimensions: '318 × 276 cm (125 × 109 in)',
    location: 'Museo del Prado, Madrid',
    imageUrl: '/art/las_meninas.jpg',
    aspect: 0.87,
    meaning:
      'At first glance a charming royal scene surrounding the young Infanta Margarita, Las Meninas is a brilliant puzzle about perspective and who is watching whom. Velázquez paints himself working on a giant canvas while the King and Queen appear reflected in a mirror at the back wall.',
    facts: [
      'The mirror at the far wall places the viewer directly in the spot of King Philip IV and Queen Mariana of Spain.',
      'The red cross of the Order of Santiago on Velázquez’s chest was added later after he received knighthood.',
      'Pablo Picasso was so fascinated by its genius that he painted 58 reinterpretations of Las Meninas in 1957.',
      'It is often hailed by art historians as one of the most intellectually complex compositions ever painted.',
    ],
    placement: { x: 11.18, y: 2.32, z: -41.4, rotationY: -Math.PI / 2, targetHeight: 2.15 },
  },

  // SOUTH RETURN WALL (left of gallery doorway, z = -23.28, facing North -Z)
  {
    id: 'american_gothic',
    title: 'American Gothic',
    artist: 'Grant Wood',
    year: '1930',
    origin: 'Eldon, Iowa, USA',
    movement: 'American Regionalism',
    medium: 'Oil on beaverboard',
    dimensions: '78 × 65.3 cm (30.7 × 25.7 in)',
    location: 'Art Institute of Chicago',
    imageUrl: '/art/american_gothic.jpg',
    aspect: 0.83,
    meaning:
      'Inspired by a modest white wooden house featuring a pointed Gothic revival window, Grant Wood imagined the stoic father and daughter who might live inside it. The painting became an enduring emblem of quiet resilience, rural heritage, and American identity.',
    facts: [
      'The two figures were actually modeled by Grant Wood’s own sister, Nan Wood, and his local dentist, Dr. Byron McKeeby.',
      'The house still stands in Eldon, Iowa, and is known today as the American Gothic House.',
      'The vertical tines of the farmer’s pitchfork deliberately echo the vertical seams of his overalls and the lines of the window behind him.',
      'Grant Wood won $300 and a bronze medal when the painting debuted at the Art Institute of Chicago in 1930.',
    ],
    placement: { x: -6.2, y: 2.32, z: -23.28, rotationY: Math.PI, targetHeight: 2.1 },
  },
];
