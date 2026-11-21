let renderGen;

function setup() {
    let cnv = createCanvas(window.innerWidth, window.innerHeight);
    cnv.parent("canvas_container");

    let reset_button = document.getElementById("reset-button");
    reset_button.onclick = regenerate;
    
    regenerate();
}

function regenerate() {
    clear();
    let c = new Composition();
    renderGen = c.render();
    loop();
}

function draw() {
    let val = renderGen.next();
    if (val.done) {
        noLoop();
    }
}

class Composition {
    constructor() {
        this.magic = random();

        if (this.magic < 0.33 || this.magic > 0.75) {
            // Darker scheme
            this.bgCols = [
                color("#16476A"),
                color("#132440"),
                color("#452829"),
            ];
        } else {
            // Lighter scheme
            this.bgCols = [
                color("#A3CEF1"),
                color("#D4F1F9"),
                color("#F1E3D3"),
            ];
        }

        this.accentCols = [
            color("#EFECE3"),
            color("#C0C9EE"),
        ];
    
        push();
        colorMode(HSB);
        // add light pastel hues for all colors of rainbow to accents

        for (let h = 0; h < 360; h += 30) {
            let col = color(h, 30, 95);
            this.accentCols.push(col);
        }
        pop();


    }

    *renderSnowflake(x, y, size, col) {
        let symmetry = floor(random(5, 9));
        let rotation = random() * TAU;

        let n = noise(x * 0.002, y * 0.002);
        col = lerpColor(col, color(255), n);

        let coreSize = size * random(0.1, 0.3);
        let szRange = [min(width,height)*0.0015, min(width,height)*0.003];

        let totalYields = 0;
        let yieldSkipper = 3;
        let tryYield = () => {
            totalYields++;
            if (totalYields % yieldSkipper == 0) {
                return true;
            } else {
                return false;
            }
        }

        noStroke();
        // fill(transCol(col, 0.2));
        
        for(let i = 0; i < coreSize*40; i++) {
            let randA = random() * TAU;
            let randR = random() * coreSize;
            let cx = x + cos(randA) * randR;
            let cy = y + sin(randA) * randR;
            fill(transCol(col, random()));
            circle(cx, cy, random(...szRange));
           if (tryYield()) yield;
        }

        let extendCounts = (size - coreSize) / (min(width,height)*0.0005);

        for(let i = 0; i < extendCounts; i++) {
            let len = coreSize + (i / extendCounts) * (size - coreSize);
            // fill(col);
            for(let j = 0; j < symmetry; j++) {
                let angle = rotation + (j / symmetry) * TAU;
                let fx = x + cos(angle) * len + random(-size*0.02, size*0.02);
                let fy = y + sin(angle) * len + random(-size*0.02, size*0.02);
                fill(transCol(col, random()));
                circle(fx, fy, random(...szRange));
            }
            if (tryYield()) yield;
        }

        let symmObjectsCt = floor(random(3, 7));
        let symmObjects = [];
        for(let i = 0; i < symmObjectsCt; i++) {
            let type = random(["circle", "line", "line"]);
            let relPos = random(0.2, 0.9);
            let sz = random(size*0.05, size*0.35);
            let a = random() * TAU;
            symmObjects.push({type, relPos, sz, a});
        }

        for(let obj of symmObjects) {
            let startPos = coreSize + obj.relPos * (size - coreSize);

            for(let j = 0; j < symmetry; j++) {
                let angle = rotation + (j / symmetry) * TAU;
                let fx = x + cos(angle) * startPos;
                let fy = y + sin(angle) * startPos;
                fill(transCol(col, random()));

                if (obj.type == "circle") {
                    
                    for(let k = 0; k < 15 * obj.sz; k++) {
                        let randA = random() * TAU;
                        let randR = random() * obj.sz * 0.5;
                        let cx = fx + cos(randA) * randR;
                        let cy = fy + sin(randA) * randR;
                        fill(transCol(col, random()));
                        circle(cx, cy, random(...szRange));
                        if (tryYield()) yield;
                    }
                } else if (obj.type == "line") {
                    let a = angle + obj.a * TAU;
                    let endX = fx + cos(a) * obj.sz;
                    let endY = fy + sin(a) * obj.sz;
                   
                    for(let k = 0; k < obj.sz / (min(width,height)*0.00025); k++) {
                        let t = k / (obj.sz / (min(width,height)*0.0005));
                        let lx = lerp(fx, endX, t) + random(-obj.sz*0.1, obj.sz*0.1);
                        let ly = lerp(fy, endY, t) + random(-obj.sz*0.1, obj.sz*0.1);
                        fill(transCol(col, random()));
                        circle(lx, ly, random(...szRange));
                        if (tryYield()) yield;
                    }
                }
            }
        }   

        yield;
    }

    *render() {
        // First, do layered gradient background
        gradientBackground(this.bgCols, this.accentCols);
        yield;

        // Next, draw snowflakes
        let numFlakes = 300;
        let szRange = [min(width,height)*0.015, min(width,height)*0.05];
        let positions = [];
        let failedAttempts = 0;

        while (positions.length < numFlakes || failedAttempts < 1500) {
            let x = random(width);
            let y = random(height);
            let size = random(...szRange);

            // check for overlap with existing positions
            let overlapping = false;
            for (let pos of positions) {
                let d = dist(x, y, pos[0], pos[1]);
                if (d < (size + pos[2]) * 0.6) { // 0.6 is a spacing factor
                    overlapping = true;
                    break;
                }
            }

            if (!overlapping) {
                positions.push([x, y, size]);
            } else {
                failedAttempts++;
            }
        }

        let flakeGens = [];

        for (let i = 0; i < numFlakes; i++) {
            let [x, y, size] = positions[i];
            let col = random(this.accentCols);
            let flakeGen = this.renderSnowflake(x, y, size, col);
            flakeGens.push(flakeGen);
        }
        while (flakeGens.length > 0) {
            for (let gen of flakeGens) {
                gen.next();
            }
            flakeGens = flakeGens.filter(gen => !gen.next().done);

            yield;
        }

        yield;
    }
}