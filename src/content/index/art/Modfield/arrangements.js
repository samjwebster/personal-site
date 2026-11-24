
function arrangePointsGrid(sz, padding, randomness = 0) {
    let pts = [];

    let rows = max(2, floor((height - padding * 2) / sz) + 1);
    let cols = max(2, floor((width - padding * 2) / sz) + 1);

    for(let r = 0; r < rows; r++) {
        let rt = randomness != 0 ? (r + random(-randomness/2, randomness/2)) / (rows - 1) : r / (rows - 1);
        rt = constrain(rt, 0, 1);
        let y = lerp(padding, height - padding, rt);
        for(let c = 0; c < cols; c++) {
            let ct = randomness != 0 ? (c + random(-randomness/2, randomness/2)) / (cols - 1) : c / (cols - 1);
            ct = constrain(ct, 0, 1);
            let x = lerp(padding, width - padding, ct);
            pts.push([x, y]);
        }
    }
    return pts;
}

function arrangePointsRotatedGrid(sz, padding, randomness = 0) {
    let hyp = 1.5*sqrt(width * width + height * height);
    let pts = [];
    let angle = random(0.075, 0.425)*PI; // avoid 0 and PI/2 to prevent perfect grid alignment, that's just a regular grid which we already have

    let ctr = [width/2, height/2];

    // Create bounding corners for a hyp x hyp square rotated angle around the center of the canvas
    let tl = [ctr[0] + cos(angle + PI) * hyp / 2, ctr[1] + sin(angle + PI) * hyp / 2];
    let tr = [ctr[0] + cos(angle) * hyp / 2, ctr[1] + sin(angle) * hyp / 2];
    let bl = [ctr[0] + cos(angle + PI/2) * hyp / 2, ctr[1] + sin(angle + PI/2) * hyp / 2];
    let br = [ctr[0] + cos(angle - PI/2) * hyp / 2, ctr[1] + sin(angle - PI/2) * hyp / 2];

    let bbox_check = (start, end) => {
        let minX = min(start[0], end[0]);
        let maxX = max(start[0], end[0]);
        let minY = min(start[1], end[1]);
        let maxY = max(start[1], end[1]);
        return (maxX < padding || minX > width - padding || maxY < padding || minY > height - padding);
    }

    let dim = ceil(hyp / (sz * 1.50)); // this method packs kinda tight bc angle, maybe improve later
    for(let i = 0; i < dim; i++) {
        let ti = randomness != 0 ? (i + random(-randomness/2, randomness/2)) / dim : i / dim;
        let start = lerpPos(tl, bl, ti);
        let end = lerpPos(tr, br, 1 - ti);

        if(bbox_check(start, end)) continue;

        for(let j = 0; j < dim; j++) {
            let tj = randomness != 0 ? (j + random(-randomness/2, randomness/2)) / dim : j / dim;
            let pos = lerpPos(start, end, tj);
            if(pos[0] < padding || pos[0] > width - padding || pos[1] < padding || pos[1] > height - padding) {
                continue;
            }
            pts.push(pos);
        }
    }
    return pts;
}

function arrangePointsOffsetGrid(sz, padding, randomness = 0) {
    let pts = [];

    let rows = ceil((height - padding * 2) / sz);
    let cols = ceil((width - padding * 2) / sz);

    let offsetDir = random([0, 1]);
    let offsetTAmt = offsetDir === 0 ? (1/rows)/2 : (1/cols)/2;

    let r = 0, c = 0;

    for(r = 0; r < rows; r++) {
        for(c = 0; c < cols; c++) {
            let rt = randomness != 0 ? (r + random(-randomness/2, randomness/2)) / rows : r / rows;
            let ct = randomness != 0 ? (c + random(-randomness/2, randomness/2)) / cols : c / cols;

            if(offsetDir === 0 && c % 2 === 1) rt += offsetTAmt;
            else if(offsetDir == 1 && r % 2 == 1) ct += offsetTAmt;

            if(rt > 1 || ct > 1) continue;

            let y = lerp(padding, height - padding, rt);
            let x = lerp(padding, width - padding, ct);
            pts.push([x, y]);
        }
    }
    return pts;
}

function arrangePointsRadial(sz, center, padding, randomness = 0) {
    let pts = [];

    let [cx, cy] = center;

    let currRadius = 0;

    while(true) {
        if(currRadius == 0) {
            pts.push([cx, cy]);
        } else {
            let circumference = TAU * currRadius;
            let numPoints = ceil(circumference / (sz * 1.05));
            let tmp = [];
            for(let i = 0; i < numPoints; i++) {
                let t = randomness != 0 ? (i + random(-randomness/2, randomness/2)) / numPoints : i / numPoints;
                let angle = t * TAU;
                let x = cx + cos(angle) * currRadius;
                let y = cy + sin(angle) * currRadius;
                if(x < padding || x > width - padding || y < padding || y > height - padding) {
                    continue;
                }
                tmp.push([x, y]);
            }
            if(tmp.length == 0) return pts; // go until we reach a radius that exceeds the bounds
            pts.push(...tmp);
        }
        currRadius += sz;
    }
}
