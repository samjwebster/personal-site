class Mapping {
    constructor(topLeft, topRight, bottomLeft, bottomRight) {
        this.topLeft = topLeft;
        this.topRight = topRight;
        this.bottomLeft = bottomLeft;
        this.bottomRight = bottomRight;
    }

    map(i, j) {
        let xTop = lerpPos(this.topLeft, this.topRight, i);
        let xBottom = lerpPos(this.bottomLeft, this.bottomRight, i);
        let p = lerpPos(xTop, xBottom, j);

        return p;
    }

    renderEdges() {
        push();
        stroke(p.r());
        strokeWeight(3);
        line(...this.topLeft, ...this.topRight);
        line(...this.topRight, ...this.bottomRight);
        line(...this.bottomRight, ...this.bottomLeft);
        line(...this.bottomLeft, ...this.topLeft);
        pop();
    }

    renderFill(c) {
        push();
        stroke(c);
        fill(c);
        beginShape();
        vertex(...this.topLeft);
        vertex(...this.topRight);
        vertex(...this.bottomRight);
        vertex(...this.bottomLeft);
        endShape(CLOSE);
        pop();
    }
}

function createBaseMapping(t) {
    let amt = min(width, height)*t;
    let topLeft = [
        amt,
        amt,
    ];
    let topRight = [
        width - amt,
        amt,
    ];
    let bottomLeft = [
        amt,
        height - amt,
    ];
    let bottomRight = [
        width - amt,
        height - amt,
    ];

    return new Mapping(topLeft, topRight, bottomLeft, bottomRight);
}

function createRandomMapping() {
    // Create a random mapping such the corners are within the canvas and do not create an intersecting polygon
    let topLeft = [
        random(0.25)*width,
        random(0.25)*height,
    ];
    let topRight = [
        random(0.75, 1)*width,
        random(0.25)*height,
    ];
    let bottomLeft = [
        random(0.25)*width,
        random(0.75, 1)*height,
    ];
    let bottomRight = [
        random(0.75, 1)*width,
        random(0.75, 1)*height,
    ];

    return new Mapping(topLeft, topRight, bottomLeft, bottomRight);
}

function createRandomMappingGrid() {
    let centerTopLeft = [
        random(0.25)*width,
        random(0.25)*height,
    ];
    let centerTopRight = [
        random(0.75, 1)*width,
        random(0.25)*height,
    ];
    let centerBottomLeft = [
        random(0.25)*width,
        random(0.75, 1)*height,
    ];
    let centerBottomRight = [
        random(0.75, 1)*width,
        random(0.75, 1)*height,
    ];

    let centerMapping = new Mapping(centerTopLeft, centerTopRight, centerBottomLeft, centerBottomRight);

    let leftTopLeft = [
        random(-1, -0.5)*width,
        random(0.5)*height,
    ];
    let leftBottomLeft = [
        random(-1, -0.5)*width,
        random(0.5, 1)*height,
    ];

    let leftMapping = new Mapping(leftTopLeft, centerTopLeft, leftBottomLeft, centerBottomLeft);

    let rightTopRight = [
        random(1.5, 2)*width,
        random(0.5)*height,
    ];
    let rightBottomRight = [
        random(1.5, 2)*width,
        random(0.5, 1)*height,
    ];
    let rightMapping = new Mapping(centerTopRight, rightTopRight, centerBottomRight, rightBottomRight);

    let topTopLeft = [
        random(0.5)*width,
        random(-1, -0.5)*height,
    ];
    let topTopRight = [
        random(0.5, 1)*width,
        random(-1, -0.5)*height,
    ];
    let topMapping = new Mapping(topTopLeft, topTopRight, centerTopLeft, centerTopRight);

    let bottomBottomLeft = [
        random(0.5)*width,
        random(1.5, 2)*height,
    ];
    let bottomBottomRight = [
        random(0.5, 1)*width,
        random(1.5, 2)*height,
    ];
    let bottomMapping = new Mapping(centerBottomLeft, centerBottomRight, bottomBottomLeft, bottomBottomRight);

    let topLeftTopLeft = [
        random(-1, -0.5)*width,
        random(-1, -0.5)*height,
    ];
    let topLeftMapping = new Mapping(topLeftTopLeft, topTopLeft, leftTopLeft, centerTopLeft);

    let topRightTopRight = [
        random(1.5, 2)*width,
        random(-1, -0.5)*height,
    ];
    let topRightMapping = new Mapping(topTopRight, topRightTopRight, centerTopRight, rightTopRight);

    let bottomLeftBottomLeft = [
        random(-1, -0.5)*width,
        random(1.5, 2)*height,
    ];
    let bottomLeftMapping = new Mapping(leftBottomLeft, centerBottomLeft, bottomLeftBottomLeft, bottomBottomLeft);

    let bottomRightBottomRight = [
        random(1.5, 2)*width,
        random(1.5, 2)*height,
    ];
    let bottomRightMapping = new Mapping(centerBottomRight, rightBottomRight, bottomBottomRight, bottomRightBottomRight);

    let mappings = [
        [topLeftMapping, topMapping, topRightMapping],
        [leftMapping, centerMapping, rightMapping],
        [bottomLeftMapping, bottomMapping, bottomRightMapping],
    ];

    return mappings;
}