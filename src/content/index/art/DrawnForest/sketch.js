// Made for a pen plotter (the original recorded an SVG while drawing): black ink lines on
// cream, with each shape first masked out in the background color so nearer things hide
// farther ones. Lines fade out with depth.
let one_mm, renderGenerator, bgCol;

let enable_depth_filter = true;

let colors = {
    sky: [],
    leaf: null,
    grass: null,
    bark: null
};

function setup() {
    let cnv = createCanvas(window.innerWidth, window.innerHeight);
    cnv.parent("canvas_container");

    // The original's "paper" was the window at 5px per mm
    one_mm = 5;
    dim = min(width, height);

    colors.sky = [color('black')];
    colors.leaf = color('black');
    colors.grass = color('black');
    colors.bark = color('black');

    bgCol = color("#f6eee3");

    let reset_button = document.getElementById("reset-button");
    reset_button.onclick = regenerate;

    regenerate();
}

function regenerate() {
    clear();
    let c = new Composition();
    renderGenerator = c.render();
    loop();
}

function draw() {
    let val = renderGenerator.next();
    if (val.done) {
        noLoop();
    }
}

function getColorByDepth(z, coloredCol, blackCol) {
    let thresh = 0.33 * dim;
    if (z < -thresh) return blackCol;
    if (z > thresh) return coloredCol;
    let t = (z + thresh) / (2 * thresh);
    return random() < t ? coloredCol : blackCol;
}

function rollRenderChanceByDepth(z) {
    let threshNeg = -0.40 * dim;
    let threshPos = 0.15 * dim;
    let t = map(z, threshNeg, threshPos, 0.25, 1);
    return random() < t;
}

class Composition {
    constructor() {
        this.allRenderParts = [];
        this.generate();
    }

    generate() {
        this.horizonY = height * 0.75;

        this.generateTrees();
        this.generateGrass();

        this.allRenderParts.sort((a, b) => a.z - b.z);
    }

    yToFauxDepth(y) {
        this.zRange = [-dim * 0.5, dim * 0.5];
        return map(y, this.horizonY, height, this.zRange[0], this.zRange[1]);
    }

    generateTrees() {
        this.trees = [];

        let treeXRange = [-0.1 * width, 1.1 * width];
        let treeYRange = [this.horizonY + dim * 0.1, height * 1.05];
        let treeSizeRange = [one_mm * 50, one_mm * 125];

        let ct_mms = min(width, height) / one_mm;
        let treeCount = floor(random(0.1, 0.25) * ct_mms);

        for (let i = 0; i < treeCount; i++) {
            let t = i / treeCount;
            let tnxt = (i + 1) / treeCount;
            let x = lerp(...treeXRange, random(t, tnxt));


            let fauxDepth = random();

            let y = lerp(...treeYRange, fauxDepth);
            // let z = lerp(...this.zRange, fauxDepth);
            let z = this.yToFauxDepth(y);

            let size = random(...treeSizeRange);
            this.trees.push(new Tree(createVector(x, y, z), size, "default"));
        }

        for (let tree of this.trees) {
            this.allRenderParts.push(...tree.allRenderParts());
        }
    }

    generateGrass() {
        this.grass = [];

        let grassRes = one_mm;
        let ctX = ceil(width / grassRes);
        let ctY = ceil((1.1 * height) - this.horizonY) / grassRes;

        for (let i = 0; i < ctX; i++) {
            let x = random(i, i + 1) * grassRes;
            for (let j = 0; j < ctY; j++) {
                let fauxDepth = j / ctY;
                let y = this.horizonY + random(j, j + 1) * grassRes;
                let z = this.yToFauxDepth(y);

                let n = noise(x * 0.05, z * 0.05);
                let yOffset = map(n, 0, 1, -0.05, 0.05) * dim;
                y += yOffset;

                this.grass.push(new GrassBlade(createVector(x, y, z)));
            }
        }

        for (let blade of this.grass) {
            this.allRenderParts.push({
                z: blade.z,
                obj: blade,
            });
        }
    }

    renderBg() {
        background(bgCol);
        noFill();

        let sunPos = [
            random(0.1, 0.9) * width,
            random(0.1, 0.5) * this.horizonY,
        ];

        let sunR = dim * 0.025;
        let rFactor = 1.35;
        let rDimFactor = 0.99;
        let ct = 150;

        for (let i = 0; i < ct; i++) {
            let c = i % colors.sky.length;
            stroke(colors.sky[c]);

            let currCircumference = TWO_PI * sunR;
            let numPts = floor(currCircumference / (0.005 * dim));
            let angleOffset = random(TWO_PI);
            let dashVertexCt = max(2, floor(numPts * random(0.025, 0.05)));
            let skipVertexCt = dashVertexCt;

            for (let j = 0; j < numPts;) {
                beginShape();
                let dashEnd = min(j + dashVertexCt, numPts);
                for (; j < dashEnd; j++) {
                    let t = j / numPts;
                    let a = angleOffset + t * TWO_PI;
                    let x = sunPos[0] + cos(a) * sunR;
                    let y = sunPos[1] + sin(a) * sunR;
                    vertex(x, y);
                }
                endShape();
                j += skipVertexCt;
            }
            sunR *= rFactor;
            rFactor *= rDimFactor;
            rFactor = max(rFactor, 1.01);
        }


        renderMask([
            createVector(0, this.horizonY),
            createVector(width, this.horizonY),
            createVector(width, height),
            createVector(0, height),
        ]);

    }

    *render() {
        this.renderBg();
        yield;

        let skipper = 500;
        let ctr = 0;

        for (let part of this.allRenderParts) {
            part.obj.render();

            ctr += 1;
            if (ctr % skipper == 0) yield;
        }

        yield;
    }
}

function getTreeTypeData(type) {
    let data = {
        "default": {
            max_depth: 6,

            // Extend properties
            extend_likelihood_range: {
                trunk: [1.0, 0.95],
                default: [0.70, 0.30],
            },
            extend_angle_strength: {
                trunk: [0.10, 0.15],
                default: [0.15, 0.25],
            },
            extend_mag_range: {
                trunk: [0.90, 0.40],
                default: [0.66, 0.33],
            },
            extend_w_range: {
                trunk: [1.0, 0.80],
                default: [0.90, 0.5],
            },
            extend_up_strength: {
                trunk: [0.05, 0.15],
                default: [0.05, 0.20],
            },

            // Offshoot properties
            offshoot_likelihood_range: {
                trunk: [0.90, 0.26],
                default: [0.80, 0.10],
            },
            num_attempts: 3,
            offshoot_angle_strength: [0.20, 0.50],
            offshoot_normal_influence: [0.40, 0.80],
            offshoot_mag_range: [0.99, 0.80],
            offshoot_w_range: [0.90, 0.70],
            offshoot_up_strength: [0.025, 0.15],
            offshoot_early_break: [0.0, 0.0],
        }
    }
    return data[type] || data["default"];
}

class Tree {
    constructor(start_pos, size, type) {
        this.start_pos = start_pos;
        this.size = size;
        this.type = type;

        this.n = { ...pnoise }
        this.n.seed(random() * 10000);

        this.data = getTreeTypeData(type); // the 'dna' for generating the tree
        this.branches = [];
        this.generate();

    }

    generate() {
        let trunk_w = this.size * 0.10;
        let trunk_len = this.size * 0.5;
        let b = p5.Vector.add(this.start_pos, createVector(0, -trunk_len));

        let trunk = new Branch(
            this,
            this.start_pos,
            b,
            trunk_w,
            0
        );
        trunk.is_trunk = true;
        this.branches.push(trunk);

        let growing = [trunk];
        while (growing.length > 0) {
            let new_growing = [];
            for (let b of growing) {
                let result = b.extend();
                if (result) {
                    this.branches.push(result);
                    new_growing.push(result);
                }

                let results = b.offshoot();
                if (results.length > 0) {
                    this.branches.push(...results);
                    new_growing.push(...results);
                }
            }
            growing = new_growing;
        }

        let subdivision_threshold = 0.01 * min(width, height);
        let subdivided_branches = [];
        for (let b of this.branches) {
            subdivided_branches = subdivided_branches.concat(b.subdivide(subdivision_threshold));
        }
        this.branches = subdivided_branches;

        for (let b of this.branches) {
            b.generateRenderParts();
        }
    }

    allRenderParts() {
        let parts = [];

        for (let b of this.branches) {
            parts.push({
                z: b.z_avg,
                obj: b,
            });

            let leaves = b.generateLeaves();
            for (let l of leaves) {
                parts.push({
                    z: l.z,
                    obj: l,
                });
            }
        }

        return parts;
    }
}

class Branch {
    constructor(tree, a, b, w, depth) {
        this.tree = tree;
        this.a = a;
        this.b = b;
        this.l = p5.Vector.dist(a, b);
        this.z_avg = (a.z + b.z) / 2;
        this.w = w;
        this.depth = depth;
        this.depth_t = depth / tree.data.max_depth;
        this.is_trunk = false;

        this.prev = null
        this.next = null

        this.dirAB = p5.Vector.sub(this.b, this.a).normalize();
        let normal = createVector(-this.dirAB.y, this.dirAB.x).setMag(this.w / 2);
        this.bottomLeft = p5.Vector.add(this.a, normal);
        this.bottomRight = p5.Vector.sub(this.a, normal);

        this.baseCol = colors.bark;

        this.strokeCol = getColorByDepth(this.z_avg, this.baseCol, color('black'));
    }

    extend() {
        if (this.depth == this.tree.data.max_depth) return false;

        let extend_likelihood_range = this.is_trunk ? this.tree.data.extend_likelihood_range.trunk : this.tree.data.extend_likelihood_range.default;
        let extend_likelihood = lerp(...extend_likelihood_range, this.depth_t);
        if (random() > extend_likelihood) return false;

        let extend_mag_range = this.is_trunk ? this.tree.data.extend_mag_range.trunk : this.tree.data.extend_mag_range.default;
        let mag = random(0.9, 1.0) * lerp(...extend_mag_range, this.depth_t) * this.l;

        let extend_angle_strength_range = this.is_trunk ? this.tree.data.extend_angle_strength.trunk : this.tree.data.extend_angle_strength.default;
        let extend_angle_strength = lerp(...extend_angle_strength_range, this.depth_t);
        let dir_like = p5.Vector.add(
            this.dirAB.copy(),
            p5.Vector.random3D().mult(random(0.9, 1.0) * extend_angle_strength)
        ).normalize();

        let up_dir = createVector(0, -1, 0);
        let up_t_range = this.is_trunk ? this.tree.data.extend_up_strength.trunk : this.tree.data.extend_up_strength.default;
        let lerp_up_t = lerp(...up_t_range, this.depth_t);
        dir_like = p5.Vector.lerp(dir_like, up_dir, lerp_up_t);

        let new_b = p5.Vector.add(this.b, dir_like.mult(mag));

        let extend_w_range = this.is_trunk ? this.tree.data.extend_w_range.trunk : this.tree.data.extend_w_range.default;
        let maxW = lerp(...extend_w_range, this.depth_t);
        let minW = maxW * 0.5;
        let new_w = random(minW, maxW) * this.w;

        let new_branch = new Branch(this.tree, this.b, new_b, new_w, this.depth + 1);
        this.next = new_branch;
        if (this.is_trunk) {
            new_branch.is_trunk = true;
        }

        return new_branch;
    }

    _offshoot(aroundAngle) {
        if (this.depth == this.tree.data.max_depth) return false;

        let offshoot_likelihood_range = this.is_trunk ? this.tree.data.offshoot_likelihood_range.trunk : this.tree.data.offshoot_likelihood_range.default;
        let offshoot_likelihood = lerp(...offshoot_likelihood_range, this.depth_t);
        if (random() > offshoot_likelihood) return false;

        let mag = random(0.9, 1.0) * lerp(...this.tree.data.offshoot_mag_range, this.depth_t) * this.l;

        let angle_strength = lerp(...this.tree.data.offshoot_angle_strength, this.depth_t);

        // Build a random side direction in the plane normal to branch direction AB.
        let ref = abs(this.dirAB.dot(createVector(0, -1, 0))) > 0.95 ? createVector(1, 0, 0) : createVector(0, -1, 0);
        let n1 = p5.Vector.cross(this.dirAB, ref).normalize();
        let n2 = p5.Vector.cross(this.dirAB, n1).normalize();
        let branch_normal = p5.Vector.add(
            n1.copy().mult(cos(aroundAngle)),
            n2.copy().mult(sin(aroundAngle))
        ).normalize();

        let normal_influence = lerp(...this.tree.data.offshoot_normal_influence, this.depth_t);
        branch_normal = p5.Vector.lerp(branch_normal, this.dirAB, normal_influence).normalize();

        let dir_like = p5.Vector.add(
            branch_normal,
            p5.Vector.random3D().mult(random(0.9, 1.0) * angle_strength)
        ).normalize();

        let up_dir = createVector(0, -1, 0);
        let lerp_up_t = lerp(...this.tree.data.offshoot_up_strength, this.depth_t);
        dir_like = p5.Vector.lerp(dir_like, up_dir, lerp_up_t);

        let startingPosT = random(0.2, 0.8);
        let newA = p5.Vector.lerp(this.a, this.b, startingPosT);
        let new_b = p5.Vector.add(newA, dir_like.mult(mag));

        let maxW = lerp(...this.tree.data.offshoot_w_range, this.depth_t);
        let minW = maxW * 0.5;
        let new_w = random(minW, maxW) * this.w;

        let new_branch = new Branch(this.tree, newA, new_b, new_w, this.depth + 1);
        new_branch.prev = this;

        return new_branch;
    }

    offshoot() {
        if (this.depth == 0 && random() < 0.98) return [];

        let offshoots = [];
        for (let i = 0; i < this.tree.data.num_attempts; i++) {
            let t = i / this.tree.data.num_attempts;
            let t_next = (i + 1) / this.tree.data.num_attempts;
            let a = random(t, t_next) * TAU;

            let offshoot = this._offshoot(a);
            if (offshoot) offshoots.push(offshoot);

            for (let off of offshoots) {
                if (random() < lerp(...this.tree.data.offshoot_early_break, this.depth_t)) {
                    return offshoots;
                }
            }
        }

        return offshoots;
    }

    subdivide(threshold) {
        let count = ceil(dist(this.a.x, this.a.y, this.b.x, this.b.y) / threshold);
        if (count <= 1) return [this];

        let new_branches = [];
        let prev = this.prev;
        let next_w = this.next ? this.next.w : 0;
        for (let i = 0; i < count; i++) {
            let t = i / count;
            let t_next = (i + 1) / count;
            let new_a = p5.Vector.lerp(this.a, this.b, t);
            let new_b = p5.Vector.lerp(this.a, this.b, t_next);
            let new_w = lerp(this.w, next_w, t);
            let new_branch = new Branch(this.tree, new_a, new_b, new_w, this.depth + t);
            new_branch.prev = prev;
            if (prev) prev.next = new_branch;
            new_branch.is_trunk = this.is_trunk;
            new_branches.push(new_branch);
            prev = new_branch;
        }
        new_branches[new_branches.length - 1].next = this.next;
        if (this.next) this.next.prev = new_branches[new_branches.length - 1];

        return new_branches;
    }

    generateRenderParts() {
        let verts = [this.bottomLeft, this.bottomRight];
        let leftEdge = [this.bottomLeft];
        let rightEdge = [this.bottomRight];
        if (this.next) {
            verts.push(this.next.bottomRight, this.next.bottomLeft);
            leftEdge.push(this.next.bottomLeft);
            rightEdge.push(this.next.bottomRight);
        } else {
            verts.push(this.b);
            leftEdge.push(this.b);
            rightEdge.push(this.b);
        }

        let bottomEdge = [
            this.bottomLeft, this.bottomRight
        ];

        this.renderParts = {
            "verts": verts,
            "leftEdge": leftEdge,
            "rightEdge": rightEdge,
            "bottomEdge": bottomEdge,
        };

        for (let key in this.renderParts) {
            let part = this.renderParts[key];
            let part2D = part.map(v => [v.x, v.y]);
            this.renderParts[key] = part2D;
        }

        let nDetail = 0.02;
        let popRes = 0.0025 * min(width, height);
        let offStrength = 0.05 * this.w;

        for (let key in this.renderParts) {
            let newPts = populateVerts(this.renderParts[key], popRes);

            for (let pt of newPts) {
                let n = this.tree.n.perlin2(pt[0] * nDetail, pt[1] * nDetail);
                let a = n * TAU;
                pt[0] += cos(a) * offStrength;
                pt[1] += sin(a) * offStrength;
            }

            this.renderParts[key] = newPts.map(p => createVector(p[0], p[1], this.z_avg));
        }
    }

    generateLeaves() {
        if (this.depth < this.tree.data.max_depth * 0.60 && this.next != null) return [];

        let leaves = [];
        let num_leaves = floor(random(3, 7));
        let z_range = 0.5;
        for (let i = 0; i < num_leaves; i++) {
            let t = random();
            let rPos = randomPosInCircle(0, 0, this.w * 5);
            let bPos = p5.Vector.lerp(this.a, this.b, t);
            let pos = p5.Vector.add(bPos, createVector(rPos[0], rPos[1], 0));
            let size = random(0.0075, 0.0125) * this.tree.size;
            let rot = random() * TAU;
            let z = random(-z_range, z_range) + this.z_avg;
            pos.z = z;
            leaves.push(new Leaf(this, pos, size, rot));
        }
        return leaves;
    }

    render() {
        renderMask(this.renderParts.verts);
        renderEdge(this.renderParts.leftEdge, this.strokeCol, this.z_avg);
        renderEdge(this.renderParts.rightEdge, this.strokeCol, this.z_avg);

        if (this.is_trunk && this.prev == null) {
            renderEdge(this.renderParts.bottomEdge, this.strokeCol, this.z_avg);
        }
    }
}

class Leaf {
    constructor(br, pos, size, rot) {
        this.br = br;
        this.pos = pos;
        this.z = pos.z;
        this.size = size;
        this.rot = rot;

        this.verts = this.computeLeafVerts(pos.x, pos.y, size, rot);

        this.baseCol = colors.leaf;

        this.strokeCol = getColorByDepth(this.z, this.baseCol, color('black'));
    }

    computeLeafVerts(cx, cy, radius, rot) {
        let verts = [];

        let numVerts = 20;

        let aStart = rot - PI;

        for (let i = 0; i < numVerts; i++) {
            let t = i / numVerts;
            let a = aStart + t * TWO_PI;
            let r;
            if (t < 0.5) {
                r = map(t, 0, 0.5, radius * 0.25, radius);
            } else {
                r = map(t, 0.5, 1.0, radius, radius * 0.25);
            }
            let x = cx + cos(a) * r;
            let y = cy + sin(a) * r;
            verts.push(createVector(x, y, this.z));

        }


        return verts;
    }

    render() {
        renderMask(this.verts);
        renderEdge(this.verts, this.strokeCol, this.z);
    }
}

function renderMask(verts) {
    fill(bgCol);
    stroke(bgCol);
    beginShape();
    for (let v of verts) {
        vertex(v.x, v.y);
    }
    endShape(CLOSE);
}

function renderEdge(edge, col = color('black'), z = 0) {
    if (enable_depth_filter) {
        // Convert edge into series of edges with continuous successful depth rolls
        let newEdge = [];
        let currentSegment = [];
        let maxCooldown = ceil(0.10 * edge.length);
        let cooldown = 0;
        for (let v of edge) {
            if (cooldown > 0 || rollRenderChanceByDepth(v.z)) {
                currentSegment.push(v);
                cooldown -= 1;
            } else {
                if (currentSegment.length > 1) {
                    newEdge.push(currentSegment);
                }
                currentSegment = [];
                cooldown = maxCooldown;
            }
        }
        if (currentSegment.length > 1) {
            newEdge.push(currentSegment);
        }
        edge = newEdge;
    } else {
        edge = [edge];
    }



    noFill();
    stroke(col);
    for (let segment of edge) {
        beginShape();
        for (let v of segment) {
            vertex(v.x, v.y);
        }
        endShape();
    }
}

function randomPosInCircle(x, y, r) {
    let angle = random(TAU);
    let radius = r * sqrt(random());
    let px = x + radius * cos(angle);
    let py = y + radius * sin(angle);
    return [px, py];
}

class GrassBlade {
    constructor(pos) {
        this.pos = pos;
        this.z = pos.z;
        this.height = random(0.03, 0.05) * dim;
        if (random() < 0.05) this.height *= 2; // Random tall grass
        this.verts = this.computeVerts();

        this.baseCol = colors.grass;

        this.strokeCol = getColorByDepth(this.z, this.baseCol, color('black'));
    }

    computeVerts() {
        let verts = [];

        let base = this.pos.copy();
        let tip = createVector(
            base.x + random(-this.height * 0.22, this.height * 0.22),
            base.y - this.height,
            base.z
        );

        let spineDir = p5.Vector.sub(tip, base);
        let normal = createVector(-spineDir.y, spineDir.x, 0);
        if (normal.magSq() > 0) normal.normalize();

        let wavePhase = random(TAU);
        let waveStrength = this.height * random(0.025, 0.055);
        let baseHalfWidth = this.height * random(0.08, 0.13);
        let segments = max(5, ceil(this.height / 12));

        let leftEdge = [];
        let rightEdge = [];

        for (let i = 0; i <= segments; i++) {
            let t = i / segments;
            let point = createVector(
                lerp(base.x, tip.x, t),
                lerp(base.y, tip.y, t),
                lerp(base.z, tip.z, t)
            );

            let taper = pow(1 - t, 0.85);
            let wobble = sin(wavePhase + t * PI) * waveStrength * taper;
            point.add(p5.Vector.mult(normal, wobble));

            let widthProfile = pow(1 - t, 1.35);
            let halfWidth = lerp(baseHalfWidth, this.height * 0.012, 1 - widthProfile);
            let offset = p5.Vector.mult(normal, halfWidth * (0.95 + 0.1 * sin(wavePhase + t * TWO_PI)));

            leftEdge.push(p5.Vector.add(point, offset));
            rightEdge.push(p5.Vector.sub(point, offset));
        }

        verts.push(...leftEdge);
        for (let i = rightEdge.length - 1; i >= 0; i--) {
            verts.push(rightEdge[i]);
        }

        return verts;
    }

    render() {
        renderMask(this.verts);
        renderEdge(this.verts, this.strokeCol);
    }
}