
// Normal shape funcs
function doShape(verts) {
    beginShape();
    for(let v of verts) vertex(...v);
    endShape(CLOSE);
}

// Always do fills then strokes if there's overlapping shapes, otherwise they can be done together

function normalSquareShape(pos, rot, sz, dim, strokeCol, fillCol, fillOpacity, doFill) {
    if(doFill) fill(colTrans(fillCol, fillOpacity));
    else noFill();
    stroke(strokeCol);
    doShape(getRectCorners(sz * dim, sz * dim, rot, pos));
}

function normalRectShape(pos, rot, sz, dim, strokeCol, fillCol, fillOpacity, doFill) {
    if(doFill) fill(colTrans(fillCol, fillOpacity));
    else noFill();
    stroke(strokeCol);
    doShape(getRectCorners(sz*dim/2, sz*dim, rot, pos));
}

function normalCircleShape(pos, rot, sz, dim, strokeCol, fillCol, fillOpacity, doFill) {
    if(doFill) fill(colTrans(fillCol, fillOpacity));
    else noFill();
    stroke(strokeCol);
    circle(...pos, sz * dim);
}

function normalTriShape(pos, rot, sz, dim, strokeCol, fillCol, fillOpacity, doFill) {
    let h = sz * dim * sin(PI/3);
    let verts = [
        [pos[0], pos[1] - 2*h/3],
        [pos[0] - sz*dim/2, pos[1] + h/3],
        [pos[0] + sz*dim/2, pos[1] + h/3]
    ];

    if(rot != 0) {
        let cosR = cos(rot);
        let sinR = sin(rot);
        for(let v of verts) {
            let x = v[0] - pos[0];
            let y = v[1] - pos[1];
            let xRot = x * cosR - y * sinR;
            let yRot = x * sinR + y * cosR;
            v[0] = xRot + pos[0];
            v[1] = yRot + pos[1];
        }
    }

    if(doFill) fill(colTrans(fillCol, fillOpacity));
    else noFill();
    stroke(strokeCol);
    doShape(verts);
}

function normalDashSpacer(pos, rot, dim, strokeCol, fillCol, fillOpacity, doFill) {
    noFill(); // See shapeCaller: the fill was always fully transparent
    stroke(strokeCol);
    doShape(getRectCorners(dim, dim / 4, rot, pos));
}

function normalCrossSpacer(pos, rot, dim, strokeCol, fillCol, fillOpacity, doFill) {
    let verts = getCrossVerts(pos, rot, dim);

    noFill(); // See shapeCaller: the fill was always fully transparent
    stroke(strokeCol);
    doShape(verts);
}

// Sketchy shape funcs
function sketchySquareShape(pos, rot, sz, dim, strokeCol, fillCol, fillOpacity, doFill) {
    let shapeVertRes = 0.075 * min(width, height);
    let pts = getRectVerts(pos, rot, sz * dim, sz * dim, shapeVertRes);
    sketchyShape(pts, strokeCol, fillCol, doFill);
}

function sketchyRectShape(pos, rot, sz, dim, strokeCol, fillCol, fillOpacity, doFill) {
    let shapeVertRes = 0.075 * min(width, height);
    let pts = getRectVerts(pos, rot, sz * dim / 2, sz * dim, shapeVertRes);
    sketchyShape(pts, strokeCol, fillCol, doFill);
}

function sketchyCircleShape(pos, rot, sz, dim, strokeCol, fillCol, fillOpacity, doFill) {
    let shapeVertRes = 0.075 * min(width, height);
    let verts = getEllipseVerts(pos, sz * dim, sz * dim, shapeVertRes);
    sketchyShape(verts, strokeCol, fillCol, doFill);
}

function sketchyTriShape(pos, rot, sz, dim, strokeCol, fillCol, fillOpacity, doFill) {
    let h = sz * dim * sin(PI/3);
    let verts = [
        [pos[0], pos[1] - 2*h/3],
        [pos[0] - sz*dim/2, pos[1] + h/3],
        [pos[0] + sz*dim/2, pos[1] + h/3]
    ];

    if(rot != 0) {
        let cosR = cos(rot);
        let sinR = sin(rot);
        for(let v of verts) {
            let x = v[0] - pos[0];
            let y = v[1] - pos[1];
            let xRot = x * cosR - y * sinR;
            let yRot = x * sinR + y * cosR;
            v[0] = xRot + pos[0];
            v[1] = yRot + pos[1];
        }
    }

    sketchyShape(verts, strokeCol, fillCol, doFill);
}

// Spacer funcs
function sketchyDashSpacer(pos, rot, dim, strokeCol, fillCol, fillOpacity, doFill) {
    let shapeVertRes = 0.075 * min(width, height);
    let pts = getRectVerts(pos, rot, dim, dim / 4, shapeVertRes);
    sketchyShape(pts, strokeCol, fillCol, doFill);
}

function sketchyCrossSpacer(pos, rot, dim, strokeCol, fillCol, fillOpacity, doFill) {
    let shapeVertRes = 0.075 * min(width, height);

    let verts = getCrossVerts(pos, rot, dim);
    sketchyShape(verts, strokeCol, fillCol, doFill);
}

// Misc shape rendering functions

function getRectCorners(w, h, rot = 0, center = [0, 0]) {
    let hw = w / 2;
    let hh = h / 2;
    let corners = [
        [-hw, -hh],
        [hw, -hh],
        [hw, hh],
        [-hw, hh]
    ];
    if(rot != 0) {
        let cosR = cos(rot);
        let sinR = sin(rot);
        for(let c of corners) {
            let x = c[0] * cosR - c[1] * sinR;
            let y = c[0] * sinR + c[1] * cosR;
            c[0] = x + center[0];
            c[1] = y + center[1];
        }
    } else {
        for(let c of corners) {
            c[0] += center[0];
            c[1] += center[1];
        }
    }
    return corners;
}

function getRectVerts(pos, rot, dim_a, dim_b, res) {
    
    let corners = getRectCorners(dim_a, dim_b, rot, pos);

    let edge1 = ptsAB(corners[0], corners[1], res);
    let edge2 = ptsAB(corners[1], corners[2], res);
    let edge3 = ptsAB(corners[2], corners[3], res);
    let edge4 = ptsAB(corners[3], corners[0], res);

    // remove repeats
    edge2.shift(); // already in edge1
    edge3.shift(); // already in edge2
    edge4.shift(); // already in edge3
    edge4.pop(); // already in edge1

    return [...edge1, ...edge2, ...edge3, ...edge4];
}

function getEllipseVerts(pos, dim_a, dim_b, res) {
    let verts = [];
    let circum;
    if(dim_a == dim_b) {
        circum = TAU * dim_a / 2;
    } else {
        circum = PI * (3*(dim_a + dim_b) - sqrt((3*dim_a + dim_b)*(dim_a + 3*dim_b))); // Ramanujan approximation
    }
        
    let n = max(12, ceil(circum / res));
    for(let i = 0; i < n; i++) {
        let t = i / n;
        let angle = t * TAU;
        let x = cos(angle) * dim_a / 2;
        let y = sin(angle) * dim_b / 2;
        verts.push([pos[0] + x, pos[1] + y]);
    }
    
    return verts;
}


function sketchyShape(pts, strokeCol, fillCol, doFill=false) {


    let maxOffset = 0.005 * min(width, height);

    pts.push(pts[0]); // close the loop for easier processing

    noStroke();
    if(doFill) {
        fill(fillCol);
        beginShape();
        for(let pos of pts) {
            vertex(...pos);
        }
        endShape(CLOSE);
    }

    let l = 0;
    for(let i = 1; i < pts.length; i++) {
        l += dist(...pts[i], ...pts[i-1]);
    }

    let res = 0.00050 * min(width, height);
    let steps = ceil(l / res);

    let rRange = [0.00075, 0.00125];
    rRange = rRange.map(r => r * min(width, height));
    
    let colOptions = [strokeCol];
    for(let i = 0; i < 5; i++) {
        colOptions.push(colTrans(strokeCol, lerp(0.25, 0.75, i/4)));
    }

    for(let i = 0; i < steps; i++) {
        let t = i / steps;
        let pos = lerpPts(pts, t);
        circle(...pos, random(...rRange));

        let a = random() * TAU;
        let r = random() * random(0.75) * maxOffset;
        

        pos[0] += cos(a) * r;
        pos[1] += sin(a) * r;


        fill(random(colOptions));
        circle(...pos, random(...rRange));
    }
}

function getCrossVerts(pos, rot, dim) {
    let halfDim = dim / 2;
    let corners1 = getRectCorners(dim, dim / 4, rot, pos);
    let corners2 = getRectCorners(dim / 4, dim, rot, pos);

    let intersectCorners = getRectCorners(dim / 4, dim / 4, rot, pos);

    return [corners1[1], corners1[2], intersectCorners[2], corners2[2], corners2[3], intersectCorners[3], corners1[3], corners1[0], intersectCorners[0], corners2[0], corners2[1], intersectCorners[1]];
}
