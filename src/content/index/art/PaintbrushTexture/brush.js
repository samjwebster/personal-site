class Brush {
    constructor() {

        this.width = random(0.009, 0.0125)*min(width, height);

        this.resetBristles();

        // console.log(this.bristles);
    }

    resetBristles() {
        this.bristles = [];
        let ct = 15;
        for(let i = 0; i < ct; i++) {
            let t = i/ct;
            let sizeT = lerp(0, 1, 1-t);
            let sizeRange = [0.1 * this.width, this.width];
            this.bristles.push(
                new Bristle(
                    this,
                    // (((1-t)*this.width/((ct-1)/5))*2) * random(0.5, 1),
                    lerp(...sizeRange, sizeT),
                    p5.Vector.random2D().mult(0.25)
                )
            );
        }

        // Sort bristles by size descending, so that smallest are drawn last
        this.bristles.sort((a, b) => b.size - a.size);
    }

    getLinePts(a, b) {
        let d = dist(...a, ...b);
        let dNorm = d/min(width, height);
        // let ct = ceil(dNorm/0.0015);
        let ct = ceil(dNorm/0.0005);

        // Calculate all positions
        let posAndDirs = [];
        for(let i = 0; i < ct; i++) {
            let t = i/(ct-1);   
            let p = createVector(...lerpPos(a, b, t));
            posAndDirs.push({pos: p});
        }

        // Calculate all directions between positions
        for(let i = 1; i < ct-1; i++) {
            let curr = posAndDirs[i].pos;
            let next = posAndDirs[i+1].pos;
            let dir = p5.Vector.sub(next, curr).normalize();
            posAndDirs[i].dir = dir;
        }

        // Fill in the missing first and last directions
        posAndDirs[0].dir = posAndDirs[1].dir;
        posAndDirs[ct-1].dir = posAndDirs[ct-2].dir;

        return posAndDirs;
    }

    getBezPts(a, b, aAnchor, bAnchor) {

        // console.log(a, b, aAnchor, bAnchor)

        let d = dist(...a, ...b);
        let dNorm = d/min(width, height);
        let ct = ceil(dNorm/0.0015);

        // Calculate all positions
        let posAndDirs = [];
        for(let i = 0; i < ct; i++) {
            let t = i/(ct-1);   
            // console.log(a, b, aAnchor, bAnchor)
            let p = createVector(bezierPoint(a[0], aAnchor[0], bAnchor[0], b[0], t), bezierPoint(a[1], aAnchor[1], bAnchor[1], b[1], t));
            posAndDirs.push({pos: p});
        }

        // Calculate all directions between positions
        for(let i = 1; i < ct-1; i++) {
            let curr = posAndDirs[i].pos;
            let next = posAndDirs[i+1].pos;
            let dir = p5.Vector.sub(next, curr).normalize();
            posAndDirs[i].dir = dir;
        }

        // Fill in the missing first and last directions
        posAndDirs[0].dir = posAndDirs[1].dir;
        posAndDirs[ct-1].dir = posAndDirs[ct-2].dir;

        return posAndDirs;
    }

    line(a, b, col) {
        let posAndDirs = this.getLinePts(a, b);
        this.render(posAndDirs, col);
    }

    bez(a, b, aAnchor, bAnchor, col) {
        let posAndDirs = this.getBezPts(a, b, aAnchor, bAnchor);
        this.render(posAndDirs, col);
    }

    render(posAndDirs, col) {
        this.bristles.forEach(b => b.getPtsLeftRight(posAndDirs));

        // We blur the shadow a bit when drawing
        // drawingContext.filter = 'blur('+(width*0.01)+'px)';
        // this.bristles.forEach(b => b.renderShadow(col));
        // drawingContext.filter = 'none';
        this.bristles.forEach(b => b.render(col));
        

        if(random() > 0.90) this.resetBristles();
    }
}

class Bristle {
    constructor(b, size, offset) {
        this.brush = b;
        this.size = size;
        this.offset = offset;

        this.tint = random([
            color(random()*255),
            p.r(),
        ]);

        this.activeRange = [
            random(0.50),
            random(0.75, 1),
        ];

        this.easeInRange = [
            0, random(0.1, 0.4),
        ];

        this.easeOutRange = [
            random(
                this.easeInRange[1] + 0.1,
                0.90,
            ), 1,
        ];

        this.zIndex = random()*1000;
    }

    // Future idea: make this way more efficient:
    // Calculate pos and dirs once for the whole line in Brush
    // Then, perform offsetting only in the bristle function
    // The current way repeats a lot of calculations on every bristle (pos and dirs, noise, etc.)

    getPtsLeftRight(posAndDirs) {
        let ptsLeft = [];
        let ptsRight = [];

        for(let i = 0; i < posAndDirs.length; i++) {
            let t = i/(posAndDirs.length-1);

            if(t < this.activeRange[0] || t > this.activeRange[1]) continue;

            let pos = posAndDirs[i].pos;
            let dir = posAndDirs[i].dir;

            t = map(t, this.activeRange[0], this.activeRange[1], 0, 1);

            if (t < this.easeInRange[1]) {
                t = map(t, this.easeInRange[0], this.easeInRange[1], 0, 1);
            } else if (t > this.easeOutRange[0]) {
                t = map(t, this.easeOutRange[0], this.easeOutRange[1], 1, 0);
            } else {
                t = 1;
            }

            t = ease(t);

            let r = dir.heading();
            
            let off = p5.Vector.rotate(this.offset, r);
            
            // Use t to scale the offset
            off = off.mult(t * (this.brush.width/2));

            // Position of the bristle at this point of the line
            let pBristle = pos.copy().add(off);

            let n = lerp(0.5, 1, adjNoise(pBristle.x * 0.05, pBristle.y * 0.05, this.zIndex));

            let offAmt = n*this.size;

            let pLeft = pBristle.copy().add(p5.Vector.rotate(off, HALF_PI).mult(offAmt));
            let pRight = pBristle.copy().add(p5.Vector.rotate(off, -HALF_PI).mult(offAmt));

            ptsLeft.push(pLeft);
            ptsRight.push(pRight);
        }

        ptsRight.reverse();

        this.ptsLeft = ptsLeft;
        this.ptsRight = ptsRight;

        // return [ptsLeft, ptsRight];
    }

    // Single shape rendering mode
    renderBlock(posAndDirs, col) {
        // Get the points needed to render the bristle from pos and dirs
        let ptsLeftRight = this.getPtsLeftRight(posAndDirs);
        let ptsLeft = ptsLeftRight[0];
        let ptsRight = ptsLeftRight[1];


        let tintAmt = (random()<0.9) ? 0.025 : 0.075;
        fill(lerpColor(col, this.tint, tintAmt));

        noStroke();
        // stroke(this.tint);
        // strokeWeight(0.01);
        beginShape();
        ptsLeft.forEach(p => vertex(p.x, p.y));
        ptsRight.forEach(p => vertex(p.x, p.y));
        endShape(CLOSE);

        // return;
        if(random() < 0.90) return;
        
        // Make a copy of left and right points array and shuffle them
        let ptsLeftCopy = ptsLeft.slice();
        let ptsRightCopy = ptsRight.slice();
        shuffle(ptsLeftCopy, true);
        shuffle(ptsRightCopy, true);

        let leftY = 0;
        for(let i = 0; i < 3; i++) {
            leftY += ptsLeftCopy[i].y;
        }
        leftY /= 3;

        let rightY = 0;
        for(let i = 0; i < 3; i++) {
            rightY += ptsRightCopy[i].y;
        }
        rightY /= 3;

        // Assign the top and bottom points lists
        let topPts, bottomPts;
        if(leftY < rightY) {
            topPts = ptsLeft;
            bottomPts = ptsRight;
        } else {
            topPts = ptsRight;
            bottomPts = ptsLeft;
        }

        // Draw the top lighting
        noFill();
        strokeWeight(0.05);
        stroke(lerpColor(col, color(240, 20), random(0.20, 0.75)));
        beginShape();
        topPts.forEach(p => vertex(p.x, p.y));
        endShape();
        
        // Draw the bottom lighting
        // noFill();
        stroke(lerpColor(col, color(20, 20), random(0.20, 0.75)));
        beginShape();
        bottomPts.forEach(p => vertex(p.x, p.y));
        endShape();
    }

    render(col) {
        
        let avgLeftPt = createVector(0, 0);
        this.ptsLeft.forEach(p => avgLeftPt.add(p));
        avgLeftPt.div(this.ptsLeft.length);

        let avgRightPt = createVector(0, 0);
        this.ptsRight.forEach(p => avgRightPt.add(p));
        avgRightPt.div(this.ptsRight.length);

        // Score the verticality - 0 is horizontal, 1 is vertical
        let vertScore = abs(avgLeftPt.x - avgRightPt.x) / (avgLeftPt.dist(avgRightPt) + 0.0001);
  


        let allPts = this.ptsLeft.concat(this.ptsRight);
        let middleX = 0;
        allPts.forEach(p => middleX += p.x);
        middleX /= allPts.length;
        let highestPt = allPts.reduce((a, b) => a.y < b.y ? a : b);
        let lowestPt = allPts.reduce((a, b) => a.y > b.y ? a : b);

        col = lerpColor(col, this.tint, 0.05);


        // Use verticality to strengthen the lighting
        // Less vertical (more horizontal) strokes catch more light
        let intensity = lerp(0, 0.1, 1-vertScore);

        let grad = drawingContext.createLinearGradient(middleX + random(-this.size, this.size), highestPt.y, middleX + random(-this.size, this.size), lowestPt.y);
        grad.addColorStop(0, lerpColor(col, color(0), intensity));
        grad.addColorStop(0.15, col);
        grad.addColorStop(0.85, col);
        grad.addColorStop(1, lerpColor(col, color(255), intensity));   
        drawingContext.fillStyle = grad;

        beginShape();
        allPts.forEach(p => vertex(p.x, p.y));
        endShape(CLOSE);
        return;




        // let type = random(["light", "shadow", "none"]);

        // col = lerpColor(col, this.tint, 0.05);

        // if(type == "none") {
        //     fill(col);
        // } else {
        //     let middleX = 0;
        //     allPts.forEach(p => middleX += p.x);
        //     middleX /= allPts.length;
        //     let highestPt = allPts.reduce((a, b) => a.y < b.y ? a : b);
        //     let lowestPt = allPts.reduce((a, b) => a.y > b.y ? a : b);
            
        //     if(type == "light") {
        //         // Fill with linear gradient, with high point being col and low point being lerpColor(col, color(255), 0.80)
        //         let grad = drawingContext.createLinearGradient(middleX, highestPt.y, middleX, lowestPt.y);
        //         grad.addColorStop(0, col);
        //         grad.addColorStop(0.5, col);
        //         // grad.addColorStop(1, lerpColor(col, color(255), 0.1));
        //         grad.addColorStop(0.75, lerpColor(col, color(255), 0.1));
        //         grad.addColorStop(1, lerpColor(col, color(255), 0.15));
        //         drawingContext.fillStyle = grad;
        //     } else if (type == "shadow") {
        //         // Fill with linear gradient, with high point being lerpColor(col, color(0), 0.80) and low point being col
        //         let grad = drawingContext.createLinearGradient(middleX, highestPt.y, middleX, lowestPt.y);
        //         grad.addColorStop(0, lerpColor(col, color(0), 0.1));
        //         grad.addColorStop(0.5, col);
        //         // grad.addColorStop(1, col);
        //         grad.addColorStop(0.75, lerpColor(col, color(0), 0.1));
        //         grad.addColorStop(1, lerpColor(col, color(0), 0.15));
        //         drawingContext.fillStyle = grad;
        //     }
        // }

        // strokeWeight(random(0.01, 0.25));

        // stroke(lerpColor(col, random([color(255), color(0)]), 0.25));
        
        beginShape();
        allPts.forEach(p => vertex(p.x, p.y));
        endShape(CLOSE);

        // return;

        if(random() < 0.90) return;


        



        // Draw the top lighting
        noFill();
        strokeWeight(0.1);
        stroke(lerpColor(col, color(240, 100), random(0.20, 0.75)));
        stroke(col);
        beginShape();
        topPts.forEach(p => vertex(p.x, p.y));
        endShape();
        
        // Draw the bottom lighting
        // noFill();
        stroke(lerpColor(col, color(20, 100), random(0.20, 0.75)));
        stroke(col);
        beginShape();
        bottomPts.forEach(p => vertex(p.x, p.y));
        endShape();
    }

    renderShadow(col) {

        let allPts = this.ptsLeft.concat(this.ptsRight);
        let yOffset = this.size*random(0.01,0.15);

        noStroke();
        fill(lerpColor(
            color(red(col), green(col), blue(col), 0.25*255),
            color(0, 0), 
            0.10
        ));
        beginShape();
        allPts.forEach(p => vertex(p.x, p.y + yOffset));
        endShape(CLOSE);

        return;
    }
}

function ease(x) {
    return 1 - (1 - x) * (1 - x);
}

function setOpacity(c, o) {
    return color(red(c), green(c), blue(c), o*255);
}