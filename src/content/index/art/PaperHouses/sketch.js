// Originally a fixed 500x500 canvas: sizes are scaled by s = min(width, height)/500 and
// the house/cloud counts grow with the window's aspect ratio.
let s, renderGen, granulated = false;

function setup() {
    let cnv = createCanvas(window.innerWidth, window.innerHeight);
    cnv.parent("canvas_container");

    dim = min(width, height);
    s = dim / 500;

    let reset_button = document.getElementById("reset-button");
    reset_button.onclick = regenerate;

    regenerate();
}

function regenerate() {
    clear();
    background(0);

    let c = new Composition();
    renderGen = c.render();
    granulated = false;
    loop();
}

function draw() {
    if(!renderGen.next().done) return;
    if(!granulated) {
        granulate(12);
        granulated = true;
    }
    noLoop();
}

class Composition {
    constructor() {
        this.palette = housePalette();

        this.skyCol = this.palette[0];
        this.cloudCol = this.palette[1];
        this.groundCol = this.palette[2];
        this.houseCols = [
            this.palette[3],
            this.palette[4],
            this.palette[5]
        ];

        this.dir = random([0, 1]);

        this.houses = [];
        let buildingCount = round(10 * width / height);
        for(let i = 0; i < buildingCount; i++) {
            this.houses.push(new House(this));
        }
        this.houses.sort((a, b) => a.pos[1] - b.pos[1]);

        this.clouds = new Clouds(this);
    }

    *render() {
        background(this.skyCol);
        yield;
        for(let layer of this.clouds.layers) {
            layer();
            yield;
        }
        for(let h of this.houses) {
            h.render();
            yield;
        }
    }

    getGroundCol(h) {
        return lerpColor(this.skyCol, this.groundCol, (h/height));
    }

    getCloudCol(h) {
        return lerpColor(this.skyCol, this.cloudCol, (h/height));
    }
}

class House {
    constructor(c) {
        this.c = c;

        this.pos = [random(0.1*width, 0.9*width), random(height*0.5, height*0.98)];

        let sizeRange = [
            lerp(20, 50, this.pos[1]/height) * s,
            lerp(75, 150, this.pos[1]/height) * s,
        ]

        this.w = random(...sizeRange);
        this.h = random(...sizeRange);
        this.d = random(...sizeRange);

        c.houseCols = shuffleArray(c.houseCols);

        this.mainCol = c.houseCols[0];
        this.roofCol = c.houseCols[1];

        this.roof_h = random(20, 100) * s;

        this.calc();
    }

    calc() {
        this.groundCol = this.c.getGroundCol(this.pos[1]);
        this.wallCol = lerpColor(this.mainCol, color(0), 0.1);

        this.pts = {};

        // Front face
        let tl = [this.pos[0]-(this.w/2), this.pos[1]-this.h];
        this.pts.frontface = [
            tl,
            [tl[0]+this.w, tl[1]],
            [tl[0]+this.w, this.pos[1]],
            [tl[0], this.pos[1]]
        ]

        // Depth face
        let tl_d = [tl[0]+(this.c.dir ? this.d * -1 : this.w), tl[1]];
        this.pts.depthface = [
            tl_d,
            [tl_d[0] + this.d, tl_d[1]],
            [tl_d[0] + this.d, tl_d[1] + this.h],
            [tl_d[0], tl_d[1] + this.h]
        ]

        // Roof
        this.pts.roofpt = [tl[0]+this.w/2, tl[1]-this.roof_h];
        if(!this.c.dir) {
            this.pts.roofpts = [
                this.pts.roofpt,
                [this.pts.roofpt[0] + this.d, this.pts.roofpt[1]],
                this.pts.depthface[1],
                this.pts.depthface[0]
            ]
        } else {
            this.pts.roofpts = [
                this.pts.roofpt,
                this.pts.depthface[1],
                this.pts.depthface[0],
                [this.pts.roofpt[0] - this.d, this.pts.roofpt[1]]
            ]
        }
    }

    render() {
        let sheet = new Sheet();

        // Main face
        sheet.add(new Polygon([
            this.pts.frontface[0],
            this.pts.roofpt,
            this.pts.frontface[1],
            this.pts.frontface[2],
            this.pts.frontface[3]
        ], this.mainCol));

        // Depth face
        sheet.add(new Polygon(this.pts.depthface, this.wallCol));

        // Roof
        sheet.add(new Polygon(this.pts.roofpts, this.roofCol));

        // Ground in front of the house
        sheet.add(new Polygon([
            [-1*width, this.pos[1]],
            [2*width, this.pos[1]],
            [2*width, height],
            [-1*width, height],
        ], this.groundCol));

        sheet.render();
    }
}

class Clouds {
    constructor(c) {
        this.c = c;
        this.layerCt = floor(random(3, 6));
        this.density = floor(random(8, 14));
        this.rRange = [dim/this.density, 4*dim/this.density];
        this.layers = [];
        this.calc();
    }

    // Each layer is a function that builds and renders its sheet when called, so only one
    // offscreen buffer exists at a time
    calc() {
        let ct = ceil(this.density * width / dim);
        for(let i = 0; i < this.layerCt; i++) {
            let ti = i/(this.layerCt-1);
            let y = lerp(0, height*0.2, 1-ti);
            let col = this.c.getCloudCol(ti*height);
            let discs = [];
            for(let j = 0; j < ct; j++) {
                let x = lerp(0, width, j/(ct-1));
                discs.push(new Disc([x, y], lerp(...this.rRange, noise(x*0.02/s, y*0.02/s)), col));
            }
            let band = new Polygon([[0, 0], [width, 0], [width, y], [0, y]], col);

            this.layers.push(() => {
                let layer = new Sheet();
                discs.forEach(d => layer.add(d));
                layer.add(band);
                layer.render();
            });
        }
    }
}

function housePalette() {
    let palettes = [
        ["#d4afb9", "#d1cfe2", "#fcf4dd", "#ddedea", "#ffc09f", "#2b1c2f"], // wildflower
        ["#f3bc5f", "#eca150", "#563935", "#b0595f", "#332331", "#aaaaaa"], // autumn
        ["#f2958c", "#e6fefe", "#ecdea5", "#cbaf89", "#f7fbbd", "#aaaaaa"], // gilded
        ["#6cbfa3", "#9fbfa7", "#f2d1a2", "#ff9f88", "#fb7777", "#ffdede"], // tropics
        ["#606c38", "#283618", "#fefae0", "#dda15e", "#bc6c25", "#ccd5ae"], // palm
        [60, 90, 120, 150, 180, 210],                                       // grey
        [30, "#003049", "#370617", "#3d405b", "#2b2d42", "#cad2c5"],        // meteor
        ["#1b4332", "#d8f3dc", "#95d5b2", "#52b788", "#2d6a4f", "#081c15"], // mint
        ["#f94144", "#f8961e", "#f9c74f", "#43aa8b", "#277da1", "#7209b7"], // vibrant
        ["#0b090a", "#660708", "#a4161a", "#ba181b", "#e5383b", "#b1a7a6"], // hotrod
        ["#edf2fb", "#d7e3fc", "#ccdbfd", "#c1d3fe", "#b6ccfe", "#abc4ff"], // frost
    ];
    return shuffleArray(random(palettes).map(c => color(c)));
}
