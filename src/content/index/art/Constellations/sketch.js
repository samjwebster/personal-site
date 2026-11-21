let c;

function setup() {
    let cnv = createCanvas(window.innerWidth, window.innerHeight);
    cnv.parent("canvas_container");

    let reset_button = document.getElementById("reset-button");
    reset_button.onclick = regenerate;
    
    regenerate();
}

function regenerate() {
    c = new Composition();
    loop();
}

function draw() {
    background(0);
    c.qt.show();
    noLoop();
}

class Composition {
    constructor() {
        this.setupQuadtree(500);
    }

    setupQuadtree(pCount = 100) {
        let boundary = new Rectangle(width/2, height/2, width/2, height/2);
        

        this.qt = new QuadTree(boundary, 4);
        for(let i = 0; i < pCount; i++) {
            let x = random(width);
            let y = random(height);
            let checker = new Circle(x, y, width*0.02);
            if(this.qt.query(checker).length == 0) {
                let p = new Point(x, y);
                this.qt.insert(p);

            } else {
                i--;
            }
        }
    }
}

function scribbleCircle(x, y, r, range = [0, 3]) {
    let density = 1;
    let count = ceil((2*PI*r)/density);

    let nStrength = r*0.25;
    let nDetail = 0.01;
    push();
    noStroke();
    for(i = 0; i < count; i++) {
        let t = i/count;
        let currA = lerp(0, TAU, t);
        let currX = x + cos(currA)*r;
        let currY = y + sin(currA)*r;
        
        let n = noise(currX*nDetail, currY*nDetail);

        let currR = lerp(...range, n);
        let currAlpha = lerp(0.4*255, 0.8*255, (1-n));

        let nA = lerp(0, TAU, n*TAU);

        currX += cos(nA)*nStrength;
        currY += sin(nA)*nStrength;

        fill(255, currAlpha);
        circle(currX, currY, currR);
    }
    pop();

}

function scribbleLine(from, to) {
    let density = 1;
    let d = dist(from.x, from.y, to.x, to.y);
    let count = d/density;


    let nStrength = width*0.001;
    let nDetail = 0.01;

    let drawOn = true;
    push();
    noStroke();
    for(let i = 0; i < count; i++) {
        if(drawOn) {
            let t = i/(count-1);
            let pos = lerpPt([from.x, from.y], [to.x, to.y], t);
            
            let n = noise(pos[0]*nDetail, pos[1]*nDetail);
            
            pos[0] += cos(n*TAU)*nStrength;
            pos[1] += sin(n*TAU)*nStrength;

            let r = lerp(0, 2, n);
            let alpha = lerp(0.4*255, 0.8*255, (1-n));
            
            fill(255, alpha);
            circle(...pos, r);
        }

        if(random() > 0.9) drawOn = !drawOn;
    }
    pop();

}

// Moved here from the old constellations quadtree.js / util.js
QuadTree.prototype.show = function () {
        stroke(255);
        noFill();
        strokeWeight(1);
        // rectMode(CENTER);
        // rect(this.boundary.x, this.boundary.y, this.boundary.w * 2, this.boundary.h * 2);

        let checkerSizes = [width*0.05, width*0.1, width*0.15];

        for (let p of this.points) {
            scribbleCircle(p.x, p.y, random(2, 5));

            let found = [];
            for(let i = 0; i < checkerSizes.length; i++) {
                let checker = new Circle(p.x, p.y, checkerSizes[i]);
                this.query(checker, found);
                if(found.length > 0) break;
            }
            
            found.forEach(f => scribbleLine(p, f));
        }
  
        if (this.divided) {
            this.northeast.show();
            this.northwest.show();
            this.southeast.show();
            this.southwest.show();
        }
    };

function mouseClicked() {
    let r = round(random() * 999999999);
    randomSeed(r);
    noiseSeed(r);
    clear();
    redraw();
}
