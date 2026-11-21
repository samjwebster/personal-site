const nScale = 0.02;

let p;
let renderGen;
let granulated = false;

function setup() {
    let cnv = createCanvas(window.innerWidth, window.innerHeight);
    cnv.parent("canvas_container");

    let reset_button = document.getElementById("reset-button");
    reset_button.onclick = regenerate;
    
    regenerate();
}

function regenerate() {
    p = palette();
    pSort(random([1, 2, 3]));
    granulated = false;

    let g = new Garden();
    renderGen = g.render();
    loop();
}

function draw() {
    val = renderGen.next();
    if(val.done) {
        noLoop();
        if(!granulated) {
            granulate(5);
            granulated = true;
        }
    }
}

class Garden {
    constructor() {
        this.horizon = random(height/2, 3*height/4);
        this.fadeCol = p[0];
        this.primary = p[1];
        this.secondary = p[2];

        this.density = random(2, 7);

        this.nDetailStart = random(0.005, 0.02);
        this.nDetailEnd = random(this.nDetailStart, 2*this.nDetailStart);

        this.nStrength = random(1, 2*this.density);
        this.aOffset = random(0, TAU);


        this.treeWidth = random(40, 110);
        this.treeDetail = random(0.001, 0.02);


        this.overheadStart = random(height/8, this.horizon/1.5);
        this.overheadEnd = random(-50, 50);
        this.overheadDetail = random(0.03, 0.05);
        this.overheadStrength = random(3, 20);
    }

    backdrop(col) {
        let ct = round(random(20,50));
        let detail = random(0.001, 0.01);
        let strength = random(5, 30);
        for(let i = 0; i < ct; i++) {
            let x = map(i, 0, ct-1, 0, width);

            push();  
            noFill();
            stroke(lerpColor(col, color(0), random(0.01, 0.04)));
            strokeWeight(random(ct,2*width/ct));
            beginShape();

            let pCt = 100;
            for(let j = 0; j < pCt; j++) {
                let y = map(j, 0, pCt-1, -10, height+10);

                let a = TAU*noise(x*detail, y*detail);

                vertex(x+cos(a)*strength, y+sin(a)*strength);
            }   

            endShape();
            pop();
        }
    }

    *render() {
        background(this.fadeCol);
        this.backdrop(this.fadeCol);

        yield;


        push();
        noStroke();
        fill(0);

        let overheadPts = [];
        let overheadCols = [];


        for(let y = this.horizon; y < height*1.1; y += this.density) {
            let yt = (y - this.horizon)/(height-this.horizon);
            let overheadCol = lerpColor(color(p[0]), color(p[3]), yt);
            let overheadY = map(y, this.horizon, height, this.overheadStart, this.overheadEnd);

            overheadPts.push([]);
            overheadCols.push(overheadCol);

            for(let x = -0.1*width; x < width*1.1; x += this.density) {

                let detailT = ((y - this.horizon)/((height*1.1) - this.horizon))
                let detail = lerp(this.nDetailStart, this.nDetailEnd, detailT);

                let n = noise(x*detail, y*detail);
                let a = this.aOffset + lerp(0, TAU, n);
                let nPt = [x + cos(a)*this.nStrength, y + sin(a)*this.nStrength];

                let g = new Grass(this, nPt, 50, lerp(PI/8, PI/4, n));

                if(random() > 0.9999 - 0.0009*(abs(nPt[0]-(width/2))/width/2)) {
                    let t = new Tree(this, nPt, random(0.8*this.treeWidth, this.treeWidth), PI/16);
                }

                let o_n = noise(x*this.overheadDetail, overheadY*this.overheadDetail);
                let o_a = TAU*o_n;
                let o_pt = [x + cos(o_a)*this.overheadStrength, overheadY + sin(o_a)*this.overheadStrength];

                overheadPts[overheadPts.length-1].push(o_pt);

                if(random() > 0.999) {
                    let h = new HangingFlower(this, o_pt, lerpColor(color(p[0]), color(p[5]), detailT), overheadCols[overheadCols.length-1], this.overheadStart-this.overheadEnd, 5);
                }
            }

            push();
            fill(overheadCols[overheadCols.length-1]);
            noStroke();
            beginShape();
            vertex(width+20, -20);
            vertex(-20, -20);

            overheadPts[overheadPts.length-1].forEach(p => vertex(...p));
            endShape(CLOSE);
            pop();
            yield;
        }

        pop();
        yield;
    }
}

class Grass {
    constructor(garden, pos, height, a) {
        this.garden = garden;
        this.pos = pos;
        this.maxHeight = height;
        this.maxA = a;

        this.blades = round(random(1, 6));

        this.generate();
    }

    generate() {
        for(let i = 0; i < this.blades; i++) {
            let startP = [this.pos[0] + random(this.maxHeight/2), this.pos[1] + random(this.maxHeight/2)];

            let bladeHeight = random(this.maxHeight);
            let bladeAngle = random((3*PI/2)-this.maxA, (3*PI/2)+this.maxA);

            let endP = [startP[0] + cos(bladeAngle)*bladeHeight, startP[1] + sin(bladeAngle)*bladeHeight];


            let dist = 0.8*((startP[1] - this.garden.horizon)/((height*1.1) - this.garden.horizon));
            let fillCol = lerpColor(color(p[0]), color(p[5]), dist);
            let strokeCol = lerpColor(color(p[0]), color(p[4]), dist);
            let specialCol = lerpColor(color(p[0]), color(p[3]), dist);

            fill(fillCol);
            stroke(strokeCol);

            beginShape();
            vertex(startP[0]-1, startP[1]);
            vertex(startP[0]+1, startP[1]);
            vertex(...endP);
            endShape();

            if(random() > 0.9) {
                push();
                fill(specialCol);
                noStroke();

                let d = random(2, 8);
                circle(...endP, d);

                pop();
            }
        }
    }
}

class Tree {
    constructor(garden, pos, width, a, startingA = (3*PI/2)) {
        this.garden = garden;
        this.pos = pos;
        this.width = width;

        
        this.maxA = a;
        this.startingA = startingA;


        this.mainTree = [];

        this.leftPts = [];
        this.rightPts = [];

        let dist = 0.9*((this.pos[1] - this.garden.horizon)/((height*1.1) - this.garden.horizon));
        // let treeCol = lerpColor(color(p[0]), color(p[2]), dist);
        this.col = lerpColor(color(p[0]), color(p[2]), dist);
        this.col2 = lerpColor(color(p[0]), color(p[3]), dist);
        this.col2 = lerpColor(this.col2, color(this.col2.levels[0], this.col2.levels[1], this.col2.levels[2], 0.5*255), 0.5);

        this.generate();
    }

    generate() {
        // Make tree path
        this.mainTree.push(this.pos);
        let last = this.pos;
        let a = this.startingA;
        while(last[1] > -0.2*height) {
            let d = random(this.garden.horizon);
            a += random(-1*this.maxA, this.maxA);

            let next = [last[0] + d*cos(a), last[1] + d*sin(a)];
            this.mainTree.push(next);
            last = next;
        }

        // Ready some lists
        let anchors = [];
        let leftPts = [];
        let rightPts = [];

        // Make anchors
        for(let i = 0; i < this.mainTree.length; i++) {
            let curr = this.mainTree[i];
            let w = this.widthGivenY(curr[1]);
            anchors.push([
                [curr[0] - (w/2), curr[1]],
                [curr[0] + (w/2), curr[1]]
            ]);
        }
        
        // Make points
        let density = 20;
        let detail = this.garden.treeDetail;
        let strength = random(4, 10);
        let aOffset = random()*TAU;
        for(let i = 0; i < this.mainTree.length - 1; i++) {
            let ct = 1 + ceil(dist(...this.mainTree[i], ...this.mainTree[i+1])/density);
            
            for(let j = 0; j < ct; j++) {
                let t = j/(ct-1)
                let left = lerpPt(anchors[i][0], anchors[i+1][0], t);
                let right = lerpPt(anchors[i][1], anchors[i+1][1], t);

                let leftA = aOffset + TAU*noise(left[0] * detail, left[1] * detail);
                let rightA = aOffset + TAU*noise(right[0] * detail, right[1] * detail);

                left = [left[0] + cos(leftA)*strength, left[1] + sin(leftA)*strength];
                right = [right[0] + cos(rightA)*strength, right[1] + sin(rightA)*strength];

                leftPts.push(right);
                rightPts.push(left);
            }
        }

        push();
        fill(this.col);
        noStroke();

        beginShape();
        leftPts.forEach(p => curveVertex(...p));
        rightPts.reverse()
        rightPts.forEach(p => curveVertex(...p));
        endShape(CLOSE);
        pop();

        

        rightPts.reverse();

        push();
        noFill();
        stroke(this.col2);
        let bandsCt = this.width/5;
        let bands = [];
        for(let i = 0; i < bandsCt; i++) {
            bands.push([]);
        }
        let st = random(1, 3);
        for(let i = 0; i < leftPts.length; i++) {
            bands.push([]);
            for(let j = 0; j < bandsCt; j++) {
                let t = j/(bandsCt);
                let curr;

                curr = lerpPt(leftPts[i], rightPts[i], t);
                if(t > 0.1 && t < 0.9);

                let currA = TAU*noise(curr[0]*0.02,curr[1]*0.02);
                curr = [curr[0] + st*cos(currA), curr[1] + st*sin(currA)];

                bands[j].push(curr);
            }
        }

        bands.forEach(b => {
            beginShape();
            b.forEach(p => {
                curveVertex(...p);
            });

            endShape();
        })
        

        pop();
        
    }

    widthGivenY(y) {
        return map(y, this.pos[1], this.pos[1] - height, this.width, this.width/2);
    }
}

class HangingFlower {
    constructor(garden, pos, colA, colB, maxDist, maxSize) {
        this.garden = garden;
        this.pos = pos;
        this.colVine = colA;
        this.colBulb = colB;
        this.vineLength = random(maxDist/2, maxDist);
        this.bulbSize = random(maxSize/2,maxSize);

        this.generate();
    }

    generate() {
        this.p2 = [this.pos[0], this.pos[1]+this.vineLength];
        push();
        noFill();
        stroke(this.colVine);
        strokeWeight(random());
        line(...this.pos, ...this.p2);

        noStroke();
        fill(this.colBulb);
        circle(...this.p2, this.bulbSize);

        pop();
    }
}

function pSort(type) {
    if(type == 1) {
        p = shuffleArray(p);
        return;
    } else {
        p.sort((a, b) => {
            return (a.levels[0] + a.levels[1] + a.levels[2]) - (b.levels[0] + b.levels[1] + b.levels[2]);
        });
    }
    if(type == 3) { // Method 3: Light to Dark
        p.reverse();
    }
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

function linearGradient(sX, sY, eX, eY, colorS, colorE){
    let gradient = drawingContext.createLinearGradient(
         sX, sY, eX, eY
    );
    gradient.addColorStop(0, colorS);
    gradient.addColorStop(1, colorE);
    drawingContext.fillStyle = gradient;
    // drawingContext.strokeStyle = gradient;
}

function radialGradient(sX, sY, sR, eX, eY, eR, colorS, colorE){
    let gradient = drawingContext.createRadialGradient(
        sX, sY, sR, eX, eY, eR
    );

    gradient.addColorStop(0, colorS);
    gradient.addColorStop(1, colorE);
  
    drawingContext.fillStyle = gradient;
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
        // frost: [
        //     "#edf2fb",
        //     "#d7e3fc",
        //     "#ccdbfd",
        //     "#c1d3fe",
        //     "#b6ccfe",
        //     "#abc4ff",
        // ]
    }

    // palettes = {
    //     vibrant: [
    //         "#f94144",
    //         "#f8961e",
    //         "#f9c74f",
    //         "#43aa8b",
    //         "#277da1",
    //         "#7209b7",
    //     ],
    // }

    return palettes;
}

function palette() {
    palettes = getPalettes();
    let choice =  randomProperty(palettes);
    for(let i = 0; i < choice.length; i++) {
        choice[i] = color(choice[i]);
    }

    return choice;
}