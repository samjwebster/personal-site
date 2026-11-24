// Originally a 500x400 canvas; everything is measured in "units" (a tenth of the height), so
// it scales to any window. Foreground rows are now generated and drawn a few at a time
// instead of all up front, which kept well over a million tiles in memory at once.
let unit, uw, uh;
let gen;

let windDetail = 0.0001;
let windZ;

function setup() {
    let cnv = createCanvas(window.innerWidth, window.innerHeight);
    cnv.parent("canvas_container");

    dim = min(width, height);

    unit = height/10;
    uw = width/unit;
    uh = height/unit;

    let reset_button = document.getElementById("reset-button");
    reset_button.onclick = regenerate;

    regenerate();
}

function regenerate() {
    clear();
    windZ = random()*1023*1023;

    let c = new Composition(random()*99999);
    gen = c.render();
    loop();
}

function draw() {
    if(gen.next().done) noLoop();
}

class Composition {
    constructor(seed) {
        this.seed = seed;
        noiseSeed(this.seed);
        randomSeed(this.seed);
        this.setup();
        this.generate();
    }

    setup() {
        this.settings = {};

        this.settings.time = random() > 0.50 ? "day" : "night";

        this.settings.shootingStars = random()>0.75 ? true : false;
        this.settings.shootingStarThreshold = random() > 0.90 ? 0.75 : 0.98;
        this.settings.shootingStarAngle = random()*TAU;

        this.floraThreshold = 0.80;

        // Foreground Terrain Settings
        this.xDetailRange = [0.03, 0.08];
        this.yDetailRange = [0.5, 1.5];
        this.hScaleRange = [0.90, 2.0];
        this.fSizeRange = [0.04, 0.35];

        // Midground Terrain Settings
        this.midXDetailRange = [0.05, 0.1];
        this.midYDetailRange = [0.9, 1.0];
        this.midHScaleRange = [1, 2];
        this.midFSizeRange = [0.05, 0.1];

        let lightA = (
            random()>0.5 ? random(0.03, 0.25) : random(0.75, 0.97)
        ) * -PI;

        this.lightDir = createVector(cos(lightA), sin(lightA)).normalize();

        this.cols = {
            "light":  lerpColor(color("#ffebb0"), color(255), 0.5),
            "shadow": lerpColor(color("#05050d"), color(0), 0.25),
            "grass":  color("#62873d"),
            "starCols": [
                color("#BDD9F4"),
                color("#E3EDF6"),
                color("#FFF9C2"),
                color("#FFF9C5"),
                color("#DD7E72"),
            ],
        };

        this.cols.deadGrass = lerpColor(color("#D6B280"), this.cols.grass, 0.25);
        this.cols.coolGrass = lerpColor(color("#407C30"), color("blue"), 0.1);
        this.cols.moss = color("#818E09");
        this.cols.tallGrassTip = color("#856A4B");
        this.cols.tallGrass = lerpColor(this.cols.grass, this.cols.coolGrass, 0.5);

        this.cols.redFlower = color("#b02c46");
        this.cols.redStem = color("#897545");
        this.cols.redCenter = color("#D7B209");

        this.cols.yellowFlower = color("#f0e130");
        this.cols.yellowStem = color("#84A25C");
        this.cols.yellowCenter = color("#D7B209");

        this.cols.purpleFlower = color("#64289c");
        this.cols.purpleStem = color("#7FA04F");
        this.cols.purpleCenter = color("#D7B209");

        this.cols.dirtCol = lerpColor(color("#3e1c00"), this.cols.shadow, 0.5);

        this.horizon = random(1, 2.25);

        let nightCols = [
            ["night_cold", color("#020524")],
            ["night_warm", color("#17141D")],
            ["night_fire", color("#3C0E0C")],
            ["night_aurora", color("#295E55")],
            ["night_moon", color("#2D2D2D")],
            ["night_haze", color("#66603d")],
        ];

        // Daytime always uses the "blue" sky (other day skies: dreamy #e7d5f2, stormy #3f5359,
        // clear #d5ecf2, fire #EE2411, haze #F6E6AD, gray #eeeeee)
        let skyChoice;
        if(this.settings.time == "day") {
            skyChoice = ["blue", color("#3F3E76")];
        } else {
            skyChoice = random(nightCols);
        }

        this.settings.skyType = skyChoice[0];
        this.cols.sky = skyChoice[1];

        let sunsetCols = [
            ["dreamy", color("#D3647D")],
            ["stormy", color("#3F3E76")],
            ["clear", color("#F6E6AD")],
            ["dark", color("#222222")],
            ["fire", color("#FEDE24")],
            ["ghost", color("#61c4cf")],
        ];

        let sunsetChoice = random(sunsetCols);
        this.settings.sunsetType = sunsetChoice[0];
        this.cols.sunsetCol = sunsetChoice[1];

        // At night the influence is greater aka it is darker out
        if(this.settings.time == "night") {
            this.settings.skyInfluence = random(0.30, 0.50);
        } else {
            this.settings.skyInfluence = random(0.20, 0.40);
        }

        // Tint every color (except stars, light and shadow) toward the sky
        let si = this.settings.skyInfluence;
        for (let key of Object.keys(this.cols)) {
            if(key == "starCols" || key == "light" || key == "shadow") continue;
            this.cols[key] = lerpColor(this.cols[key], this.cols.sky, si);
        }

        this.cols.midgroundColRange = [
            lerpColor(this.cols.grass, this.cols.sky, 0.75),
            this.cols.sky,
        ];

        this.floraIndices = {
            redIndex:      round(random()*(1023*1023)),
            yellowIndex:   round(random()*(1023*1023)),
            purpleIndex:   round(random()*(1023*1023)),
        };

        this.grassIndices = {
            grass: round(random()*(1023*1023)),
            coolGrass: round(random()*(1023*1023)),
            deadGrass: round(random()*(1023*1023)),
            moss: round(random()*(1023*1023)),
            tallGrass: round(random()*(1023*1023)),
        }

        this.grassThresholdRanges = {
            grass:      [0.70, 1],
            coolGrass:  [0.725, 1],
            deadGrass:  [0.725, 1],
            moss:       [0.825, 1],
            tallGrass:  [0.85, 1],
        }
    }

    generate() {
        this.buffer = 0.5;
        this.step = 0.015;
        this.vStep = 0.004;

        // Midground
        let distanceSliceCount = round(random(3, 10));
        this.distanceSlices = [];

        for(let i = 0; i < distanceSliceCount; i++) {
            let t = i+1/(distanceSliceCount);
            let c = lerpColor(...this.cols.midgroundColRange, 1-t);
            let v = lerp(this.horizon*0.40, this.horizon*0.55, t);
            this.distanceSlices.push([]);
            for(let u = -this.buffer; u < uw + this.buffer; u += this.step) {
                this.distanceSlices[i].push(new Tile(this, u, v, "midground", {"col": c}));
            }
        }

        for(let currRow of this.distanceSlices) this.prepareRow(currRow);

        // Foreground: one quick pass for the terrain's top silhouette (the "dirt slice"
        // drawn behind the flora). The rows themselves are rebuilt while rendering.
        let dirtSlice = [];
        for(let v = this.horizon; v < uh + (2*this.buffer); v += this.vStep) {
            let idx = 0;
            for(let u = -this.buffer; u < uw + this.buffer; u += this.step*2) {
                let pos = new Tile(this, u, v, "foreground").pos;

                if(dirtSlice.length < idx+1) {
                    dirtSlice.push(pos);
                } else if (pos[1] < dirtSlice[idx][1]) {
                    dirtSlice[idx] = pos;
                }
                idx += 1;
            }
        }

        dirtSlice.push([width*1.25, height*1.25]);
        dirtSlice.push([width*-0.25, height*1.25]);
        this.dirtSlice = dirtSlice;
    }

    foregroundRow(v) {
        let row = [];
        for(let u = -this.buffer; u < uw + this.buffer; u += this.step*2) {
            row.push(new Tile(this, u, v, "foreground"));
        }
        this.prepareRow(row);
        return row;
    }

    // Sideways normals from each tile to the next, then pick flora/colors
    prepareRow(row) {
        for(let i = 0; i < row.length-1; i++) {
            row[i].norm = getNorm(row[i].pos, row[i+1].pos);
        }
        row.pop();
        row.forEach(f => f.generate());
    }

    *renderSky() {
        push();
        noStroke();

        let gradient = drawingContext.createLinearGradient(0, 0, 0, height);
        gradient.addColorStop(0, this.cols.sky);
        gradient.addColorStop(0.01, this.cols.sky);
        gradient.addColorStop(1, this.cols.sunsetCol);
        drawingContext.fillStyle = gradient;
        rect(0,0,width,height);

        let starCount = 150 + round(random()*300);
        let skyColTransparent = color(this.cols.sky.levels[0], this.cols.sky.levels[1], this.cols.sky.levels[2], 0);

        let shootingStarLengthRange = [
            0.2*uh*unit, 0.5*uh*unit
        ];

        if(this.settings["time"] == "night") {
            let counter = 0;
            for(let i = 0; i < starCount; i++) {
                let u = random() * uw;
                let v = random() * 0.5*uh;
                let pos = xy(u, v);
                let r = random(0.01, 0.02) * unit;

                if(this.settings.shootingStars == true && random() > this.settings.shootingStarThreshold) {
                    let a = random(-0.07, 0.07) * PI + this.settings.shootingStarAngle;
                    let l = random(...shootingStarLengthRange);
                    let pos2 = [
                        pos[0] + cos(a)*l,
                        pos[1] + sin(a)*l,
                    ];

                    if(!onScreen(...pos) && !onScreen(...pos2)) continue;

                    a -= (PI/2);

                    let noseSize = unit * random(0.001, 0.01);

                    let noseLeft = [
                        pos[0] + cos(a)*noseSize,
                        pos[1] + sin(a)*noseSize,
                    ];

                    a += PI;
                    let noseRight = [
                        pos[0] + cos(a)*noseSize,
                        pos[1] + sin(a)*noseSize,
                    ];

                    let starCol = random(this.cols.starCols);

                    gradFill(pos, pos2, starCol, skyColTransparent);

                    beginShape();
                    vertex(...noseLeft);
                    vertex(...noseRight);
                    vertex(...pos2);
                    endShape(CLOSE);

                    circle(...pos, noseSize);
                } else {
                    if(!onScreen(...pos)) continue;
                    fill(random(this.cols.starCols));
                    circle(...pos, r);
                }

                counter++;
                if(counter%10 == 9) yield 1;
            }
        }
        pop();
        yield 1;
    }

    *render() {
        push();
        noStroke();

        background(this.cols.sky);

        // Render the sky
        yield* this.renderSky();

        // Render the midground (distance terrain)
        for(let i = 0; i < this.distanceSlices.length; i++) {
            let s = this.distanceSlices[i];

            let c = s[0].data.col;

            push();
            noStroke();
            let gradient = drawingContext.createLinearGradient(0, 0, 0, height);
            gradient.addColorStop(0, c);
            gradient.addColorStop(1, this.cols.shadow);
            drawingContext.fillStyle = gradient;

            // Step 1 - make the terrain shape
            beginShape();
            s.forEach(t => vertex(...t.pos));
            vertex(width*1.25, height*1.25);
            vertex(width*-0.25, height*1.25);
            endShape(CLOSE);
            pop();

            // Step 2 - render the foliage
            s.forEach(t => t.render());

            yield 1;
        }

        // Render the dirt slice
        fill(lerpColor(
            lerpColor(this.cols.dirtCol, this.cols.grass, 0.5),
            this.cols.shadow, 0.25
        ));
        beginShape();
        this.dirtSlice.forEach(p => vertex(...p));
        endShape(CLOSE);
        yield 1;

        // Render the foreground terrain, back to front
        let renderFrequency = 5;
        let i = 0;
        for(let v = this.horizon; v < uh + (2*this.buffer); v += this.vStep) {
            this.foregroundRow(v).forEach(f => f.render());
            if(i % renderFrequency == 0) yield 1;
            i++;
        }

        pop();
        yield 0;
    }
}

class Tile {
    constructor(p, u, v, type="foreground", data = {}) {
        // Parent
        this.p = p;

        this.u = u;
        this.v = v;
        this.type = type;
        this.data = data;

        // this.pos = xy(u, v);
        this.xy = xy(u,v);
        this.x = this.xy[0];
        this.y = this.xy[1];

        this.norm = null;

        this.cols = {};

        this.setup();
    }

    setup() {
        let depth = map(this.v, 0, uh, 0, 1);
        this.depth = depth;

        if(this.type == "foreground") {
            this.nx = map(1-depth, 0, 1, ...this.p.xDetailRange, true);
            this.ny = map(1-depth, 0, 1, ...this.p.yDetailRange, true);
            this.hScale = map(1-depth, 0, 1, ...this.p.hScaleRange, true);
            // this.n = (2*adjNoise(this.u * this.nx, this.v * this.ny))-1;

            this.n = (2 * fractNoise(this.u * this.nx, this.v * this.ny))-1;

        } else if (this.type == "midground") {
            this.nx = map(1-depth, 0, 1, ...this.p.midXDetailRange, true);
            this.ny = map(1-depth, 0, 1, ...this.p.midYDetailRange, true);
            this.hScale = map(1-depth, 0, 1, ...this.p.midHScaleRange, true);

            this.n = (2*fractNoise(this.u * this.nx, this.v * this.ny))-1;
        }

        let y = lerp(this.p.horizon, uh, depth);

        this.h = (y + this.n*this.hScale)*unit;
        this.pos = [this.x, this.h];
    }

    generate() {
        // At this point, the flora tile should know everything it needs to create itself.

        let floraOptions = ["grass", "grass"];
        let ids = this.p.floraIndices;

        let nu = this.u*(this.nx*2.5);
        let nv =  this.v*(this.ny*2.5);

        let scores = [
            ["redFlower",       (1-adjNoise(nu,nv, ids.redIndex))],
            ["yellowFlower",    (1-adjNoise(nu, nv, ids.yellowIndex))],
            ["purpleFlower",    (1-adjNoise(nu, nv, ids.purpleIndex))],
        ];

        let thresh = this.p.floraThreshold;
        let m = 1-thresh;

        scores.forEach(s => {
            if(s[1] > thresh) {
                let times = floor(((s[1] - thresh)/m)*5);
                for(let n = 0; n < times; n++) {
                    floraOptions.push(s[0]);
                }
            }
        });

        // if (floraOptions != ["grass"] && random() > 0.90)
        //     console.log(floraOptions)
        // return

        let choice = random(floraOptions);

        // If we choose grass, what type?
        if(choice == "grass" || choice == "coolGrass") {
            ids = this.p.grassIndices;

            let scores = [
                ["grass",       (1-adjNoise(nu, nv, ids.grass))],
                ["coolGrass",   (1-adjNoise(nu, nv, ids.coolGrass))],
                ["deadGrass",   (1-adjNoise(nu, nv, ids.deadGrass))],
                ["moss",        (1-adjNoise(nu, nv, ids.moss))],
                ["tallGrass",   (1-adjNoise(nu, nv, ids.tallGrass))],
            ];

            // let thresh = this.p.grassThreshold;
            // let m = 1-thresh;
    
            scores.forEach(s => {
                let threshLow = this.p.grassThresholdRanges[s[0]][0];
                let threshHigh = this.p.grassThresholdRanges[s[0]][1];
                let threshDiff = threshHigh - threshLow;
                let score = s[1];
                if(score > threshLow && score < threshHigh) {
                    let t = ((score - threshLow)/threshDiff);
                    let times = floor(t*10);
                    for(let n = 0; n < times; n++) {
                        floraOptions.push(s[0]);
                    }
                }
            });
        }   

        this.floraOptions = floraOptions;

        [...new Set(this.floraOptions)].forEach(f => {
            this.cols[f] = this.p.cols[f];
        });

        if("redFlower" in this.cols) {
            this.cols["redStem"] = this.p.cols["redStem"];
            this.cols["redCenter"] = this.p.cols["redCenter"];
        }

        if("yellowFlower" in this.cols) {
            this.cols["yellowStem"] = this.p.cols["yellowStem"];
            this.cols["yellowCenter"] = this.p.cols["yellowCenter"];
        }

        if("purpleFlower" in this.cols) {
            this.cols["purpleStem"] = this.p.cols["purpleStem"];
            this.cols["purpleCenter"] = this.p.cols["purpleCenter"];
        }

        if("tallGrass" in this.cols) {
            this.cols["tallGrassTip"] = this.p.cols["tallGrassTip"];
        }

        if(this.type == "foreground") {
            let intensity = 1-clamp(
                this.norm.dot(this.p.lightDir),
                0,1
            );

            let towards;
            let amt;
            let rev = false;

            if(intensity > 0.80) {
                towards = this.p.cols.light;
                amt = map(intensity, 0.80, 1, 0, 0.25);
            } else {
                towards = this.p.cols.shadow;
                amt =  map(intensity, 0, 0.80, 0, 1);
                rev = true;
            }

            for(let n in this.cols) {
                if(rev) {
                    this.cols[n] = lerpColor(towards, this.cols[n], amt);
                } else {
                    this.cols[n] = lerpColor(this.cols[n], towards, amt);
                }
            }
        } else if (this.type == "midground") {
            for(let n in this.cols) {
                this.cols[n] = this.data.col;
            }
        }

        this.dirLeft = this.norm.copy().rotate(-PI/2);
        this.dirRight = this.norm.copy().rotate(PI/2);
        this.sectionSize = 0.25;

        this.sectionStart = [
            this.pos[0] + (this.dirLeft.x * this.sectionSize * unit),
            this.pos[1] + (this.dirLeft.y * this.sectionSize * unit),
        ];
        this.sectionEnd = [
            this.pos[0] + (this.dirRight.x * this.sectionSize * unit),
            this.pos[1] + (this.dirRight.y * this.sectionSize * unit),
        ];

        if(this.type == "foreground") {
            this.fSize = lerp(
                ...this.p.fSizeRange, this.depth
            );
        } else if (this.type == "midground") {
            this.fSize = lerp(
                ...this.p.midFSizeRange, this.depth
            );
        }

        this.fCt = 1; // 5
        this.fCt *= lerp(0.5, 2, 1-this.depth);
        // this.fCt = min(this.fCt, 2);
        // this.fCt = 3

        this.grassOptions = []
        this.floraOptions.forEach(f => {
            if(f == "grass" || f == "coolGrass" || f == "deadGrass") {
                this.grassOptions.push(f);
            }
        });
    }

    render() {
        let choice = random([random(this.floraOptions), random(this.grassOptions)]);
        if(choice == "grass" || choice == "coolGrass" || choice == "deadGrass") {
            for(let i = 0; i < this.fCt; i++) {
                this.renderGrass(choice);
            }
        } else {
            if(random() > 0.90) return;
            if(choice == "moss") {
                this.renderMoss();
            } else if(choice == "redFlower") {
                this.renderFlower("red");
            } else if(choice == "yellowFlower") {
                this.renderFlower("yellow");
            } else if(choice == "purpleFlower") {
                this.renderFlower("purple");
            } else if(choice == "tallGrass") {
                this.renderTallGrass();
            }
        }
    }

    renderGrass(choice) {
        let currPos = lerpPos(this.sectionStart, this.sectionEnd, random());

        let currHeight = random(0.4, 1) * this.fSize;
        if(choice == "coolGrass") currHeight *= 1.6;
        else if(choice == "deadGrass") currHeight *= 0.75;

        let posUp = wiggle([
            currPos[0] + (currHeight * this.norm.x * unit),
            currPos[1] + (currHeight * this.norm.y * unit),
        ], unit*0.025);
        posUp = applyWind(posUp, unit*random(0.05, 0.12))

        let posDown = wiggle([
            currPos[0] - ((currHeight/3) * this.norm.x * unit),
            currPos[1] - ((currHeight/3) * this.norm.y * unit),
        ], unit*0.025);

        let bottomOffset = this.fSize/10;
        if(choice == "coolGrass") bottomOffset = bottomOffset/3;

        let bl = [
            posDown[0] + this.dirLeft.x * unit * bottomOffset,
            posDown[1] + this.dirLeft.y * unit * bottomOffset,
        ];

        let br = [
            posDown[0] + this.dirRight.x * unit * bottomOffset,
            posDown[1] + this.dirRight.y * unit * bottomOffset,
        ];

        if(this.type == "foreground") {
            let c = lerpColor(
                this.cols[choice],
                random([this.p.cols.light, this.p.cols.shadow]), 
                random(lerp(0.01, 0.08, this.depth)),
            );
            gradFill(posUp, posDown, c, this.p.cols.shadow);
        } else if (this.type == "midground") {
            gradFill([0, 0], [0, height], this.cols[choice], this.p.cols.shadow);
        }

        noStroke();
        beginShape();
        vertex(...posUp);
        vertex(...br);
        vertex(...bl);
        endShape(CLOSE);
    }

    renderFlower(type) {
        let petalCol, centerCol, stemCol;
        let heightRange;

        if(type == "red") {
            petalCol = this.cols.redFlower;
            centerCol = this.cols.redCenter;
            stemCol = this.cols.redStem;
            heightRange = [0.90, 1.40];
        } else if (type == "yellow") {
            petalCol = this.cols.yellowFlower;
            centerCol = this.cols.yellowCenter;
            stemCol = this.cols.yellowStem;
            heightRange = [0.75, 1.25];
        } else if (type == "purple") {
            petalCol = this.cols.purpleFlower;
            centerCol = this.cols.purpleCenter;
            stemCol = this.cols.purpleStem;
            heightRange = [0.90, 1.25];
        }

        // Setup position
        let currPos = lerpPos(this.sectionStart, this.sectionEnd, random());
        let currHeight = random(...heightRange) * this.fSize;

        let posUp = wiggle([
            currPos[0] + (currHeight * this.norm.x * unit),
            currPos[1] + (currHeight * this.norm.y * unit),
        ], unit*0.025);

        let posDown = wiggle([
            currPos[0] - ((currHeight/3) * this.norm.x * unit),
            currPos[1] - ((currHeight/3) * this.norm.y * unit),
        ], unit*0.025);

        let anchor1 = wiggle(lerpPos(posDown, posUp, 0.33), unit*0.075);
        let anchor2 = wiggle(lerpPos(posDown, posUp, 0.66), unit*0.075);

        let bottomOffset = this.fSize/30;
        let offLeft = [
            this.dirLeft.x * unit * bottomOffset,
            this.dirLeft.y * unit * bottomOffset,
        ];
        let offRight = [
            this.dirRight.x * unit * bottomOffset,
            this.dirRight.y * unit * bottomOffset,
        ];

        let tl = [
            posUp[0] + offLeft[0],
            posUp[1] + offLeft[1],
        ];

        let tr = [
            posUp[0] + offRight[0],
            posUp[1] + offRight[1],
        ];

        let bl = [
            posDown[0] + offLeft[0],
            posDown[1] + offLeft[1],
        ];

        let br = [
            posDown[0] + offRight[0],
            posDown[1] + offRight[1]
        ];

        let anchor1l = [
            anchor1[0] + offLeft[0],
            anchor1[1] + offLeft[1],
        ];

        let anchor1r = [
            anchor1[0] + offRight[0],
            anchor1[1] + offRight[1],
        ];

        let anchor2l = [
            anchor2[0] + offLeft[0],
            anchor2[1] + offLeft[1],
        ];

        let anchor2r = [
            anchor2[0] + offRight[0],
            anchor2[1] + offRight[1],
        ];

        // Stem
        if(this.type == "foreground") {
            let cStem = lerpColor(
                stemCol, 
                random([this.p.cols.light, this.p.cols.shadow]), 
                random(lerp(0.01, 0.08, this.depth)),
            );
            let start = tl[1] < tr[1] ? tl : tr;
            let end = bl[1] > br[1] ? bl : br;
            gradFill(start, end, cStem, lerpColor(this.p.cols.shadow, cStem, 0.25));
        } else if (this.type == "midground") {
            gradFill([0, 0], [0, height], this.data.col, this.p.cols.shadow);
        }  

        noStroke();
        beginShape();
        vertex(...br);
        bezierVertex(...anchor1r, ...anchor2r, ...tr);
        // vertex(...tr);
        vertex(...tl);
        bezierVertex(...anchor2l, ...anchor1l, ...bl);
        // vertex(...bl);
        endShape(CLOSE);

        // New petal process: 3 steps
        // 1. petals in back - these are the tops of the petals, so influenced by sky
        // 2. center of flower - influenced by sky
        // 3. petals in front - influenced by shadow, since bottom of petals

        let topPetalPts = [];
        let bottomPetalPts = [];

        let ct = 10;
        let rx = random(5, 7)*this.fSize*unit/35;
        let ry = random(2, 4)*this.fSize*unit/35;
        let half_height = this.fSize*unit/35;
        for(let i = 0; i < random(5, 10); i++) {
            let t = i/ct;
            let a = lerp(0, TAU, t);

            let xOff = cos(a) * random(0.75, 1.25) * rx;
            let yOff = sin(a) * random(0.5, 1) * ry;

            topPetalPts.push([
                posUp[0] + xOff,
                posUp[1] + yOff - half_height,
            ]);

            xOff = cos(a) * random(0.25, 2) * rx;
            yOff = sin(a) * random(0.15, 2) * ry;

            bottomPetalPts.push([
                posUp[0] + xOff,
                posUp[1] + yOff + half_height,
            ]);
        }

        // Top Petal
        let c = lerpColor(petalCol, this.p.cols.light, random(0.025, 0.075));
        if(this.type=="foreground") fill(c);
        beginShape();
        topPetalPts.forEach(p => curveVertex(...p));
        endShape(CLOSE);

        // Center
        c = lerpColor(centerCol, this.p.cols.light, random(0.025, 0.075));
        if(this.type=="foreground") fill(c);
        ellipse(...posUp, rx/random(1,2), ry/random(1,2));

        // Bottom Petal
        c = lerpColor(petalCol, this.p.cols.shadow, random(0.15, 0.30));
        if(this.type=="foreground") fill(c);
        beginShape();
        bottomPetalPts.forEach(p => curveVertex(...p));
        endShape(CLOSE);

        return;
    }

    renderMoss() {
        let currPos = wiggle(
            lerpPos(this.sectionStart, this.sectionEnd, random()),
            unit*0.10
        );
        currPos[1] -= random(unit/20, unit/10) * this.fSize;

        let diameter = random(15, 26)*this.fSize * (unit/50);

        let halfShadow = lerpColor(this.p.cols.shadow, this.cols.moss, 0.50);

        if(this.type == "foreground") {
            let c = lerpColor(
                this.cols["moss"], 
                random([this.p.cols.light, this.p.cols.shadow]), 
                random(lerp(0.01, 0.08, this.depth)),
            );
            gradFill(
                [currPos[0], currPos[1] - diameter/2], 
                [currPos[0], currPos[1] + diameter/2], 
                c, halfShadow,
            );
        } else if (this.type == "midground") {
            gradFill([0, 0], [0, height], this.cols["moss"], this.p.cols.shadow);
        }

        noStroke();
        circle(...currPos, diameter*random(0.66, 0.80));
    }

    renderTallGrass() {
        // Setup Colors
        let c = this.cols.tallGrass, cTip = this.cols.tallGrassTip;

        // Setup position
        let currPos = lerpPos(this.sectionStart, this.sectionEnd, random());
        let currHeight = random(1.6, 2.1) * this.fSize;

        let posUp = applyWind([
            currPos[0] + (currHeight * this.norm.x * unit),
            currPos[1] + (currHeight * this.norm.y * unit),
        ], unit*0.20);

        let posDown = wiggle([
            currPos[0] - ((currHeight/3) * this.norm.x * unit),
            currPos[1] - ((currHeight/3) * this.norm.y * unit),
        ], unit*0.025);

        let anchor1 = wiggle(lerpPos(posDown, posUp, 0.33), unit*0.25);
        let anchor2 = wiggle(lerpPos(posDown, posUp, 0.66), unit*0.25);

        anchor1 = applyWind(anchor1, unit*0.10);
        anchor2 = applyWind(anchor2, unit*0.10);

        let bottomOffset = this.fSize/30;
        let offLeft = [
            this.dirLeft.x * unit * bottomOffset,
            this.dirLeft.y * unit * bottomOffset,
        ];
        let offRight = [
            this.dirRight.x * unit * bottomOffset,
            this.dirRight.y * unit * bottomOffset,
        ];

        let bl = [
            posDown[0] + offLeft[0],
            posDown[1] + offLeft[1],
        ];

        let br = [
            posDown[0] + offRight[0],
            posDown[1] + offRight[1]
        ];

        let anchor1l = [
            anchor1[0] + offLeft[0],
            anchor1[1] + offLeft[1],
        ];

        let anchor1r = [
            anchor1[0] + offRight[0],
            anchor1[1] + offRight[1],
        ];

        let anchor2l = [
            anchor2[0] + offLeft[0],
            anchor2[1] + offLeft[1],
        ];

        let anchor2r = [
            anchor2[0] + offRight[0],
            anchor2[1] + offRight[1],
        ];

        // Grass
        if(this.type == "foreground") {
            c = lerpColor(
                this.cols.tallGrass, 
                random([this.p.cols.light, this.p.cols.shadow]), 
                random(lerp(0.01, 0.08, this.depth)),
            );

            let start = posUp;
            let end = bl[1] > br[1] ? bl : br;
            gradFill(start, end, c, this.p.cols.shadow);
        } else if (this.type == "midground") {
            gradFill([0, 0], [0, height], this.data.col, this.p.cols.shadow);
        }  

        noStroke();
        beginShape();
        vertex(...br);
        bezierVertex(...anchor1r, ...anchor2r, ...posUp);
        bezierVertex(...anchor2l, ...anchor1l, ...bl);
        endShape(CLOSE);

        // Now grass tip
        if(random() < 0.75) return;

        if(this.type == "foreground") {
            for(let i = 0; i < 5; i++) {
                let t = lerp(0.95, 1, i/4);
                let p = [
                    bezierPoint(posDown[0], anchor1[0], anchor2[0], posUp[0], t),
                    bezierPoint(posDown[1], anchor1[1], anchor2[1], posUp[1], t),
                ];
    
                cTip = lerpColor(
                    this.cols.tallGrassTip, 
                    random([this.p.cols.light, this.p.cols.shadow]), 
                    random(lerp(0.01, 0.08, this.depth)),
                );
                fill(cTip);
                let diameter = random(2, 7)*this.fSize*unit/35;
                circle(...p, diameter);
            }
        }
    }
}

function adjNoise(x=0, y=0, z=0) {
    let n = noise(x, y, z);
    n = map(n, 0.18, 0.82, 0, 1);
    if(n < 0) n = 0;
    if(n > 1) n = 1;
    return n;
}

function fractNoise(x, y) {
    let levels = 5;
    let n = 0;

    let freqMod = 0.5;

    for(let i = 0; i < levels; i++) {
        let freq = pow(2, i) * freqMod;
        let amp = pow(0.5, i);
        n += noise(freq*x, freq*y) * amp;
    }

    return n;
}

function xy(u,v) {
    let x = map(u, 0, uw, 0, width);
    let y = map(v, 0, uh, 0, height);
    return [x, y];
}

function getNorm(a, b) {
    return p5.Vector.sub(
        createVector(...a),
        createVector(...b),
    ).rotate(PI/2)
    .normalize();
}

function wiggle(p, t) {
    return [
        p[0] + random(-t, t),
        p[1] + random(-t, t),
    ];
}

function applyWind(p, windStrength) {
    let windNoise = noise(p[0] * windDetail, p[1] * windDetail, windZ);
    return [
        p[0] + windStrength * windNoise,
        p[1],
    ];
}

