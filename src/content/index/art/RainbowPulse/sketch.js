const nScale = 0.02;
let d;
// let resolution = 100;
let res_x, res_y;
let worldSat = 0;
let curr_millis = 0;


function setup() {
    let cnv = createCanvas(window.innerWidth, window.innerHeight);
    cnv.parent("canvas_container");

    let reset_button = document.getElementById("reset-button");
    reset_button.onclick = regenerate;
    
    regenerate();
}

function regenerate() {
    let desiredCellSize = random(0.009, 0.015) * min(width, height);
    res_x = ceil(width/desiredCellSize);
    res_y = ceil(height/desiredCellSize);

    worldSat = 0;
    curr_millis = 0;

    d = new Diffusion;
    worldSat = round(random(50, 100));
    colorMode(HSB);
}

class Diffusion {
    constructor() {
        this.setup();
    }

    setup() {
        // (i) Select an integer q which is one of 2, 4, 8 or 64. Cells may be in any of the states 1 through q. Cells are either "fixed" or "mobile".
        this.q = random([4]);
        console.log(this.q);

        // (ii) Select a grid size s.
        this.res_x = res_x;
        this.res_y = res_y;

        // (iiia) Select integers k1 (range 5 through 100), interpreted as specifying the initial percentage concentration of cells on the grid
        this.k1 = round(random(5, 100));

        // (iiib) Select integer k2 (range 1 through minimum of s and 250), interpreted as the number of seed cells.
        this.k2 = random(1, min([this.res_x, this.res_y, 250]));

        this.cells = {
        };

        for(let i = 0; i < this.res_x; i++) {
            for(let j = 0; j < this.res_y; j++) {
                this.cells[[i, j]] = null;
            }
        }

        // (iv) Set up the initial state of the system by placing 
        //   (a) k2 "seed" cells either at random locations on the grid or at certain predetermined positions. The seed cells are all in state q (and are usually colored white) and are fixed.
        for(let i = 0; i < this.k2; i++) {
            let pos = [floor(random(this.res_x)), floor(random(this.res_y))];
            let cell = new Cell(pos, this.q, true);
            this.cells[pos] = cell;
        }
        //   (b) the remaining cells (whose number is determined by k1 and the grid size) at random empty locations. The other cells are all in state 1 and are mobile.
        for(let i = 0; i < (this.k1/100)*(this.res_x*this.res_y); i++) {
            let pos = [floor(random(this.res_x)), floor(random(this.res_y))];
            let cell = new Cell(pos, 1, false);
            this.cells[pos] = cell;
        }
    }

    step() {
        // (v) The system evolves as a succession of "steps", each of which consists of a succession of s2 "substeps".
        for(let i = 0; i < this.res_x*this.res_y; i++) {
            this.substep();
        }
        this.draw();
    }

    substep() {
        // (vi) A "substep" consists of the following process:

        // (a) Select a random location. If there is no mobile cell at this location then this substep is completed.
        let pos = [floor(random(this.res_x)), floor(random(this.res_y))];
        if(this.cells[pos] == null || this.cells[pos].fixed) return;
        

        let neighbors = [];
        let frees = [];
        for(let i = -1; i <= 1; i++) {
            for(let j = -1; j <= 1; j++) {
                if((i == 0 && j == 0) || (pos[0]+i < 0) || (pos[0]+i >= this.res_x) || (pos[1]+j < 0) || (pos[1]+j >= this.res_y)) break;
                if(this.cells[[pos[0]+i, pos[1]+j]]) {
                    neighbors.push([pos[0]+i, pos[1]+j]);
                } else {
                    frees.push([pos[0]+i, pos[1]+j]);
                }
            }
        }

        // (b) If one of the neighboring locations has a fixed cell then this mobile cell changes to a fixed cell, and is assigned a state in the range 2 through q and an appropriate color (this completes this substep).
        for(let i = 0; i < neighbors.length; i++) {
            if(this.cells[neighbors[i]].fixed) {
                this.cells[pos].fixed = true;
                this.cells[pos].timeCreated = curr_millis;
                this.cells[pos].hue = ((curr_millis/10)%360);
                this.cells[pos].state = round(random(2, this.q));


                break;
            }
        }

        if(!this.cells[pos].fixed && frees.length > 0) {
            // (c) If no neighboring location has a fixed cell then this mobile cell moves at random to one of the empty neighboring locations (if any).
            let newpos = random(frees);
            this.cells[pos].pos = newpos;

            this.cells[newpos] = new Cell(newpos, this.cells[pos].state, false);
            this.cells[pos] = null;

            // (d) If the new location of the cell is beyond the circular region centered on the central location with radius s/2 then the cell ceases to exist.

        }
        // (f) This completes a substep.
    }

    draw() {
        clear();
        background(0);
        Object.values(this.cells).forEach(c => {if(c) c.draw()});
    }
}

class Cell {
    constructor(pos, state, fixed) {
        this.pos = pos;
        this.state = state;
        this.fixed = fixed;
        this.timeCreated = 0;
        this.life = 0;
        this.dead = false;
        this.hue = 0;
    }

    revive() {
        this.state = 1; 
        this.fixed = false;
    }

    draw() {

        // console.log('debug')

        if(this.state > 1) {
            
            push();

            let val = 1-((curr_millis - this.timeCreated)/1000)*-255
            if(val <= 255) {
                this.life = min(val, 255);
            } else {
                this.life -= deltaTime/8;
                if(this.life < 0) {
                    this.state = 1; 
                    this.fixed = false;
                };
            }
            let col = color(this.hue, worldSat, this.life);
            fill(col);
            stroke(col);
        
            // stroke(255);
            // stroke(1-((curr_millis - this.timeCreated)/1000));
            let x = (this.pos[0]/res_x)*width;
            let y = (this.pos[1]/res_y)*height;

            // circle(x, y, 5);
            rect(x, y, (width/res_x)/2, (height/res_y)/2);
            pop();
        } 
    }



}



function draw() {
    curr_millis = millis()
    worldSat = map(sin(curr_millis/500), -1, 1, 0, 100);

    d.step();
}

/* UTILITY */
function granulate(amount, blur=0) {
    loadPixels();
    const d = pixelDensity();
    const pixelsCount = 4 * (width * d) * (height * d);
    for (let i = 0; i < pixelsCount; i += 4) {
        const grainAmount = random(-amount, amount);
        pixels[i] = pixels[i] + grainAmount;     // R
        pixels[i+1] = pixels[i+1] + grainAmount; // G
        pixels[i+2] = pixels[i+2] + grainAmount; // B
        pixels[i+3] = pixels[i+3] + grainAmount; // A
    }
    updatePixels();
    if(blur) filter(BLUR, blur);
}

function shuffleArray(array) {
    for (var i = array.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1));
        var temp = array[i];
        array[i] = array[j];
        array[j] = temp;
    }
    return array;
}

function lerpPt(p1, p2, t) {
    let x = lerp(p1[0], p2[0], t);
    let y = lerp(p1[1], p2[1], t);
    return [x, y];
}

function wobbleCol(col, max = 0.1) {
    let rCol = color(round(random(255)), round(random(255)), round(random(255)));
    return lerpColor(col, rCol, random(0.01, max));
}

function nPoint(point, strength = 1) {
    let a = lerp(0, 2*PI, noise(point[0] * nScale, point[1] * nScale));
    let x = point[0] + cos(a)*strength;
    let y = point[1] + sin(a)*strength;
    return [x, y];
}

function n(pt) {
    return noise(pt[0]*nScale, pt[1]*nScale);
}

function paperTexture() {
    filter(BLUR, 1);
    blend(paper, 0, 0, paper.width, paper.height, 0, 0, width, height, MULTIPLY);
    blend(paper, 0, 0, paper.width, paper.height, 0, 0, width, height, SOFT_LIGHT);
}

function mouseClicked() {
    let r = round(random() * 999999999);
    randomSeed(r);
    noiseSeed(r);
    clear();
    redraw();
}

function randomProperty(obj) {
    var keys = Object.keys(obj);
    return obj[keys[ keys.length * Math.random() << 0]];
};


// returns some nice palettes
function getPalettes() {
    let palettes = {
        wildflower: [ 
            "#d4afb9",
            "#d1cfe2",
            "#fcf4dd",
            "#ddedea",
            "#ffc09f",
            "#2b1c2f",
        ],
        autumn: [ 
            "#f3bc5f",
            "#eca150",
            "#563935",
            "#b0595f",
            "#332331",
            "#aaaaaa",
        ],
        gilded: [
            "#f2958c",
            "#e6fefe",
            "#ecdea5",
            "#cbaf89",
            "#f7fbbd",
            "#aaaaaa",
        ],
        tropics: [
            "#6cbfa3",
            "#9fbfa7",
            "#f2d1a2",
            "#ff9f88",
            "#fb7777",
            "#ffdede",
        ],
        palm: [
            "#606c38",
            "#283618",
            "#fefae0",
            "#dda15e",
            "#bc6c25",
            "#ccd5ae",
        ],
        grey: [
            60,
            90,
            120,
            150,
            180,
            210,
        ],
        meteor: [
            30,
            "#003049",
            "#370617",
            "#3d405b",
            "#2b2d42",
            "#cad2c5",
        ],
        mint: [
            "#1b4332",
            "#d8f3dc",
            "#95d5b2",
            "#52b788",
            "#2d6a4f",
            "#081c15",
        ],
        vibrant: [
            "#f94144",
            "#f8961e",
            "#f9c74f",
            "#43aa8b",
            "#277da1",
            "#7209b7",
        ],
        hotrod: [
            "#0b090a",
            "#660708",
            "#a4161a",
            "#ba181b",
            "#e5383b",
            "#b1a7a6",
        ],
        frost: [
            "#edf2fb",
            "#d7e3fc",
            "#ccdbfd",
            "#c1d3fe",
            "#b6ccfe",
            "#abc4ff",
        ]
    }
    return palettes;
}

function palette() {
    palettes = getPalettes();
    return randomProperty(palettes);
}