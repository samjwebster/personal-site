// A paper cutout layer: shapes are added to an offscreen "body", which is drawn over a
// blurred drop shadow of its own silhouette.
class Sheet {
    constructor(shadowmod = 1.01, shadowdir = [1, 1]) {
        this.shadowmod = shadowmod;
        this.shadowdir = shadowdir;

        this.body = createGraphics(width, height);
        this.body.clear();
    }

    add(obj) {
        this.body.push();
        this.body.stroke(obj.color);
        this.body.fill(obj.color);
        this.body.strokeWeight(0.5);
        if(obj.type == "polygon") {
            this.body.beginShape();
            obj.curve ?
                obj.pts.forEach(p => this.body.curveVertex(...p)) :
                obj.pts.forEach(p => this.body.vertex(...p));
            this.body.endShape(CLOSE);
        } else if(obj.type == "disc") {
            this.body.circle(...obj.pt, obj.r);
        }
        this.body.pop();
    }

    render() {
        let shadow = createGraphics(width, height);
        let offX = (dim/100)*(this.shadowdir[0] * this.shadowmod);
        let offY = (dim/100)*(this.shadowdir[1] * this.shadowmod);

        shadow.background(0, 0.2*255);
        let shadowImg = createImage(width, height);
        shadowImg.copy(shadow, 0, 0, width+offX, height+offY, 0, 0, shadow.width, shadow.height);
        shadowImg.mask(this.body);

        // Blur was 20px on the original 500px canvas
        drawingContext.filter = `blur(${round(20 * dim/500)}px)`;
        blendMode(DARKEST);
        image(shadowImg, 0, 0, shadow.width, shadow.height);
        drawingContext.filter = 'none';
        blendMode(BLEND);

        image(this.body, 0, 0, this.body.width, this.body.height);

        // Free the offscreen buffers, a composition makes a couple dozen sheets
        shadow.remove();
        this.body.remove();
    }
}

class Polygon {
    constructor(pts, color, curve = false) {
        this.type = "polygon";
        this.pts = pts;
        this.color = color;
        this.curve = curve;
    }
}

class Disc {
    constructor(pt, r, color) {
        this.type = "disc";
        this.pt = pt;
        this.r = r;
        this.color = color;
    }
}
