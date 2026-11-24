// Palette class and palette banks shared by all p5 sketches.
// Merged from the per-collection colors.js copies of the old site.

// Palette class
class Palette {
    constructor(name,level,colors) {
        this.name = name;
        this.level = level;
        this.colors = colors;
        this.size = colors.length;
    }

    getCol(i) {
        return this.colors[i];
    }

    get(i) {
        return this.colors[i];
    }

    getFloat(t, interpolate = false) {
        if(interpolate) {
            t = constrain(t, 0, 1);
            let i = floor(t * (this.size - 1));
            let j = (i + 1) % this.size;
            let f = (t * (this.size - 1)) % 1;
            return lerpColor(this.colors[i], this.colors[j], f);
        }
        let i = floor(t * (this.size - 1));
        return this.colors[i];
    }

    getRandomCol() {
        return this.colors[this.getRandomIndex()];
    }

    r() {
        return this.colors[this.getRandomIndex()];
    }

    shuffle() {
        for (var i = this.colors.length - 1; i > 0; i--) {
            var j = floor(random() * (i + 1));
            var temp = this.colors[i];
            this.colors[i] = this.colors[j];
            this.colors[j] = temp;
        }
    }

    getRandomIndex() {
        return floor(random()*this.size);
    }

    makeMonochromatic(amount=0.5, overwrite = true) {
        let focus = floor(random()*this.size);
        if (overwrite == true) {
            for(let i = 0; i < this.size; i++) {
                if(i != focus) this.colors[i] = lerpColor(this.colors[i], this.colors[focus], amount);
            }
            return;
        } 
        // else {
        //     let mono = [];
        //     for(let i = 0; i < p.length; i++) {
        //         if(i != focus) mono.push(lerpColor(this.colors[i], this.colors[focus], amount));
        //         else mono.push(this.colors[i])
        //     }
        //     return mono;
        // }   
    }

    saturate(amount) {
        push();
        colorMode(HSB);
        for(let i = 0; i < this.size; i++) {
            let c = this.colors[i];
            let h = hue(c);
            let s = saturation(c);
            let b = brightness(c);
            this.colors[i] = color(h, amount > 0.5 ? lerp(s, 100, (amount - 0.5) * 2) : lerp(0, s, amount * 2), b);
        }
        pop();
    }

    remove(idx) {
        this.colors.splice(idx, 1);
        this.size = this.colors.length;
    }

    desaturate(amount) {
        push();
        colorMode(HSB);
        for(let i = 0; i < this.size; i++) {
            let c = this.colors[i];

            let h = hue(c);
            let s = saturation(c);
            let b = brightness(c);

            let newS = lerp(s, 0, amount);
            this.colors[i] = color(h, newS, b);

        }
        pop();
    }

    // Older signature: pick the focus color and optionally return a copy instead of overwriting
    makeMonochromaticFocus(overwrite = false, focus=null, amount=0.5) {
        if(!focus) focus = floor(random()*this.size);
        if (overwrite == true) {
            for(let i = 0; i < this.size; i++) {
                if(i != focus) this.colors[i] = lerpColor(this.colors[i], this.colors[focus], amount);
            }
            return;
        } else {
            let mono = [];
            for(let i = 0; i < this.size; i++) {
                if(i != focus) mono.push(lerpColor(this.colors[i], this.colors[focus], amount));
                else mono.push(this.colors[i])
            }
            return mono;
        }   
    }
}

// Gets a random color palette from all color banks
// Gets a random palette.
//   banks:   which palette banks to draw from (default: allPalettes() default set)
//   shuffle: shuffle the palette's color order (older sketches expect bank order)
function getPalette({ banks, shuffle = true } = {}) {
    let palette = random(allPalettes(banks));
    if (shuffle) palette.shuffle();
    return palette;
}

// Utility function to draw the colors within a palette over the screen for quick viewing
function drawPalette(p) {
    for(let i = 0; i < p.size; i++) {
        let col = p.getCol(i);
        fill(col);
        stroke(col);
        rect(i*(width/p.size), 0, (width/p.size), height);
    }
}

// Gets a random bank of palettes
function getPaletteBank() {
    let options = [basicBank, porcelainBank, complimentaryBank, albersBank, bauhausBank];
    let bank = options[floor(random()*options.length)]();
    return bank;
}

// Gets a specific palette by palette name
function getPaletteByName(name) {
    let ps = allPalettes();

    let pal = null;
    ps.forEach(p => {
        if (p.name == name) pal = p;
    });
    return pal;
}

// Gets all palettes
function allPalettes(banks = [basicBank, porcelainBank, albersBank, bauhausBank, genuaryBank]) {
    return banks.flatMap(bank => bank());
}

// Basic palette bank
function basicBank() {
    return [
        new Palette("wildflower", 1, [ 
            color("#d4afb9"),
            color("#d1cfe2"),
            color("#fcf4dd"),
            color("#ddedea"),
            color("#ffc09f"),
            color("#2b1c2f"),
        ]),
        new Palette("autumn", 1, [ 
            color("#f3bc5f"),
            color("#eca150"),
            color("#563935"),
            color("#b0595f"),
            color("#332331"),
            color("#aaaaaa"),
        ]),
        new Palette("gilded", 1, [
            color("#f2958c"),
            color("#e6fefe"),
            color("#ecdea5"),
            color("#cbaf89"),
            color("#f7fbbd"),
            color("#aaaaaa"),
        ]),
        new Palette("tropics", 1, [
            color("#6cbfa3"),
            color("#9fbfa7"),
            color("#f2d1a2"),
            color("#ff9f88"),
            color("#fb7777"),
            color("#ffdede"),
        ]),
        new Palette("palm", 1, [
            color("#606c38"),
            color("#283618"),
            color("#fefae0"),
            color("#dda15e"),
            color("#bc6c25"),
            color("#ccd5ae"),            
        ]),
        new Palette("grey", 1, [
            color("#3c3c3c"),
            color("#5a5a5a"),
            color("#787878"),
            color("#969696"),
            color("#b4b4b4"),
            color("#d2d2d2"),
        ]),
        new Palette("meteor", 1, [
            color(30),
            color("#003049"),
            color("#370617"),
            color("#3d405b"),
            color("#2b2d42"),
            color("#cad2c5"),
        ]),
        new Palette("mint", 1, [
            color("#1b4332"),
            color("#d8f3dc"),
            color("#95d5b2"),
            color("#52b788"),
            color("#2d6a4f"),
            color("#081c15"),
        ]),
        new Palette("vibrant", 1, [
            color("#f94144"),
            color("#f8961e"),
            color("#f9c74f"),
            color("#43aa8b"),
            color("#277da1"),
            color("#7209b7"),
        ]),
        new Palette("hotrod", 1, [
            color("#0b090a"),
            color("#660708"),
            color("#a4161a"),
            color("#ba181b"),
            color("#e5383b"),
            color("#b1a7a6"),
        ]),
        new Palette("frost", 1, [
            color("#edf2fb"),
            color("#d7e3fc"),
            color("#ccdbfd"),
            color("#c1d3fe"),
            color("#b6ccfe"),
            color("#abc4ff"),
        ]),
    ];
}

// Porcelain palette bank
function porcelainBank() {
    return [
        new Palette("slate", 1, [
            color("#454349"),
            color("#4b545c"),
            color("#616074"),
            color("#9fa5bd"),
            color("#e8e7ed"),
        ]),
        new Palette("riverbank", 1, [
            color("#06060b"),
            color("#373d4e"),
            color("#3e4f51"),
            color("#844c34"),
            color("#a59b91"),
        ]),
        new Palette("dune", 1, [
            color("#141311"),
            color("#2c2b2c"),
            color("#a8956c"),
            color("#b1aa95"),
            color("#cfc1a6"),
        ]),
        new Palette("heather", 1, [
            color("#4e424a"),
            color("#4c3c69"),
            color("#6b5864"),
            color("#4c5c7c"),
            color("#aab0c5"),
        ]),
        new Palette("bamboo", 1, [
            color("#817a62"),
            color("#9dbf61"),
            color("#c0ca91"),
            color("#ccd4d0"),
            color("#f7edee"),
        ]),
        new Palette("holly", 1, [
            color("#373539"),
            color("#375d4f"),
            color("#bc3e43"),
            color("#749f79"),
            color("#c8a9ab"),
        ]),
        new Palette("peony", 1, [
            color("#671c20"),
            color("#86113a"),
            color("#665441"),
            color("#6b703c"),
            color("#ba3474"),
        ]),
        new Palette("crag", 1, [
            color("#152334"),
            color("#2c3b50"),
            color("#6b403c"),
            color("#885d3e"),
            color("#dde2f1"),
        ]),
        new Palette("meadow", 1, [
            color("#64741c"),
            color("#cc3d5c"),
            color("#c686c7"),
            color("#fac645"),
            color("#d3ccc0"),
        ]),
        new Palette("agate", 1, [
            color("#4f5026"),
            color("#6b4b35"),
            color("#a28077"),
            color("#fcc656"),
            color("#e4d4d3"),
        ])
    ];
}

// Complimentary color palette bank
function complimentaryBank() {
    let pairs = [
        ["aqua-vermillion", color("#1ECBE1"), color("#E1341E")],
        ["cobalt-tangerine", color("#1B84E4"), color("#E47B1B")],
        ["lapis-lemon", color("#211FE0"), color("#DEE01F")],
        ["indigo-lime", color("#5E1FE0"), color("#A1E01F")],
        ["orchid-chartreuse", color("#BF18E7"), color("#40E718")],
        ["mulberry-spring", color("#F10EBC"), color("#0EF143")],
        ["magenta-turquoise", color("#F10E78"), color("#0EF187")],
        ["scarlet-seafoam", color("#F30C3B"), color("#0CF3C4")],
    ];

    let palettes = [];
    push();
    colorMode(HSB);
    pairs.forEach(p => {
        let colors = [];
        let pairName = p[0];
        let pairCols = [p[1], p[2]];

        pairCols.forEach(c => {
            let cHue = hue(c);
            let cSat = saturation(c);
            let cBright = brightness(c);

            let cBlack = color(cHue, cSat, lerp(cBright, 255, 0.15));
            let cWhite = color(cHue, cSat, lerp(0, cBright, 0.85));

            colors.push(c);
            colors.push(cBlack);
            colors.push(cWhite);
        });

        palettes.push(new Palette(pairName, 1, colors));
    });
    pop();
    return palettes;
}

function albersBank() {
    return [
        new Palette("albers", 1, [
            color("#942E21"),
            color("#FCEE48"),
            color("#FFFFFE"),
            color("#444444"),
            color("#737882"),
        ]),
    ]
}

function bauhausBank() {
    return [
        new Palette("bauhaus1", 1, [
            color("#DBC053"),
            color("#E45E38"),
            color("#1D3B77"),
            color("#DECDBF"),
            color("#191411"),
        ]),
        new Palette("bauhaus2", 1, [
            color("#FDA31A"),
            color("#BB0202"),
            color("#050E5A"),
            color("#F9E9DB"),
            color("#020405"),
        ]),
        new Palette("bauhaus3", 1, [
            color("#F77040"),
            color("#11213C"),
            color("#FFFFFF"),
            color("#3166D4"),
            color("#FDD9DA"),
        ]),
    ]
}

function genuaryBank() {
    return [
        new Palette("bus_seat", 1, [
            color("#109FF8"),
            color("#FF7E2E"),
            color("#92EF2E"),
            color("#E00156"),
            color("#CEDD34"),
        ]),
    ];
}

function christmasBank() {
    return [
        new Palette("jolly", 1, [
            color("#D7263D"),
            color("#659DBD"),
            color("#F2E8CF"),
            color("#F8F4E3"),
            color("#3A2E39"),
        ]),
        new Palette("holly", 1, [
            color("#3C1518"),
            color("#69140E"),
            color("#A44200"),
            color("#D58936"),
            color("#136F63"),
        ]),
        new Palette("fir", 1, [
            color("#1F4529"),
            color("#47663B"),
            color("#E8ECD7"),
            color("#EED3B1"),
            color("#338833"),
        ]),
        new Palette("ice", 1, [
            color("#1C1D21"),
            color("#31353D"),
            color("#445878"),
            color("#92CDCF"),
            color("#EEF5DB"),
        ]),
        new Palette("yule", 1, [
            color("#3C1518"),
            color("#69140E"),
            color("#A44200"),
            color("#D58936"),
            color("#136F63"),
        ]),
        new Palette("evergreen", 1, [
            color("#0B3C49"),
            color("#D62828"),
            color("#F77F00"),
            color("#FCEABB"),
            color("#A5C882"),
        ]),
        new Palette("candy", 1, [
            color("#F8B195"),
            color("#F67280"),
            color("#C06C84"),
            color("#6C5B7B"),
            color("#355C7D"),
        ]),
        new Palette("white christmas", 1, [
            color("#F2E8CF"),
            color("#F3B562"),
            color("#F06060"),
            color("#7A6563"),
            color("#3D348B"),
        ]),
        new Palette("spruce", 1, [
            color("#FDF7F4"),
            color("#8EB486"),
            color("#997C70"),
            color("#685752"),
            color("#A5C882"),
        ])
    ]
}

function skyBank() {
    return [
        new Palette("wist", 1, [
            color("#711DB0"),
            color("#C21292"),
            color("#F04B4C"),
            color("#EF4040"),
            color("#FFA732"),
            color("#FFD151"),
        ]),
        new Palette("dusk", 1, [
            color("#FFA69E"),
            color("#ECD5E3"),
            color("#D5C7BC"),
            color("#9C9C9C"),
            color("#7F7F7F"),
            color("#5C5C5C"),
        ]),
        new Palette("dawn", 1, [
            color("#FFD700"),
            color("#FFA500"),
            color("#FF8C00"),
            color("#FF4500"),
            color("#FF6347"),
            color("#FF7F50"),
        ]),
        new Palette("cloud", 1, [
            color("#F0F8FF"),
            color("#E6E6FA"),
            color("#D8BFD8"),
            color("#DDA0DD"),
            color("#BA55D3"),
            color("#9370DB"),
        ]),
    ];
}

/* ---- RampenSau palettes (needs the "rampensau" lib) ---- */

// n colors along a RampenSau hue ramp: split-complementary hues (or random, well-spaced hues),
// randomly eased saturation/lightness, rotated to a random starting color.
function rampensauColors(n = 10, mode = "split") {
    let hueList;
    if(mode == "split") {
        hueList = rampensau.utils.scaleSpreadArray(
            rampensau.colorUtils.colorHarmonies.splitComplementary(random() * 360),
            n,
            0,
            rampensau.utils.lerpHue
        );
    } else if(mode == "random") {
        hueList = rampensau.colorUtils.uniqueRandomHues({
            startHue: random(0, 360),
            total: n,
            minDistance: random(20, 80),
        });
    }

    let sRange = [0.50, 0.90];
    let lRange = [random(0.05, 0.95), random(0.05, 0.95)];
    while(abs(lRange[0] - lRange[1]) < 0.50) lRange = [random(0.05, 0.95), random(0.05, 0.95)];

    let colors = rampensau.generateColorRamp({
        hueList: hueList,
        sRange: sRange,
        lRange: lRange,
        hEasing: randomEasingFunction(),
        sEasing: randomEasingFunction(),
        lEasing: randomEasingFunction(),
        total: n,
    });

    push();
    colorMode(HSB);
    colors = colors.map(c => color(c[0], c[1] * 100, c[2] * 100));
    pop();

    let rotateIndex = floor(random(0, colors.length));
    return [...colors.slice(rotateIndex), ...colors.slice(0, rotateIndex)];
}

function randomEasingFunction() {
    let easingFunctions = [
        (x) => x, // Linear
        (x) => 1 - Math.cos((x * Math.PI) / 2), // Ease In Sine
        (x) => Math.sin((x * Math.PI) / 2), // Ease Out Sine
        (x) => -(Math.cos(Math.PI * x) - 1) / 2, // Ease In Out Sine
        (x) => x * x, // Ease In Quad
        (x) => 1 - (1 - x) * (1 - x), // Ease Out Quad
        (x) => x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2, // Ease In Out Quad
        (x) => x * x * x, // Ease In Cubic
        (x) => 1 - Math.pow(1 - x, 3), // Ease Out Cubic
        (x) => x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2, // Ease In Out Cubic
        (x) => x * x * x * x, // Ease In Quart
        (x) => 1 - Math.pow(1 - x, 4), // Ease Out Quart
        (x) => x < 0.5 ? 8 * x * x * x * x : 1 - Math.pow(-2 * x + 2, 4) / 2, // Ease In Out Quart
        (x) => x * x * x * x * x, // Ease In Quint
        (x) => 1 - Math.pow(1 - x, 5), // Ease Out Quint
        (x) => x < 0.5 ? 16 * x * x * x * x * x : 1 - Math.pow(-2 * x + 2, 5) / 2, // Ease In Out Quint
        (x) => (x === 0 ? 0 : Math.pow(2, 10 * x - 10)), // Ease In Expo
        (x) => (x === 1 ? 1 : 1 - Math.pow(2, -10 * x)), // Ease Out Expo
        (x) => {
            if (x === 0) return 0;
            if (x === 1) return 1;
            if (x < 0.5) return Math.pow(2, 20 * x - 10) / 2;
            return (2 - Math.pow(2, -20 * x + 10)) / 2;
        }, // Ease In Out Expo
        (x) => 1 - Math.sqrt(1 - Math.pow(x, 2)), // Ease In Circ
        (x) => Math.sqrt(1 - Math.pow(x - 1, 2)), // Ease Out Circ
        (x) => x < 0.5 ? (1 - Math.sqrt(1 - Math.pow(2 * x, 2))) / 2 : (Math.sqrt(1 - Math.pow(-2 * x + 2, 2)) + 1) / 2, // Ease In Out Circ
        (x, fr) => x + (-fr + Math.random() * fr * 2) * 0.5, // Relative Random 50
        (x) => Math.random(), // Random
    ];
    return random(easingFunctions);
}
