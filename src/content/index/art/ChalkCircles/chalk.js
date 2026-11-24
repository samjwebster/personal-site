function chalkDraw(pts, col, sz, jitter=0.125) {
    if(pts.length == 0) return;

    let dirs = [];
    for(let i = 0; i < pts.length - 1; i++) {
        let a = pts[i];
        let b = pts[i + 1];
        let dir = createVector(b[0] - a[0], b[1] - a[1]).normalize();
        dirs.push(dir);
    }
    if(dirs.length > 0) {
        dirs.push(dirs[dirs.length - 1]);
    }

    let snap = 0.005 * min(width, height);
    let snapChance = 0.025;

    let cols = [];
    let colCts = 5;
    colorMode(HSB);
    for(let i = 0; i < colCts; i++) {
        colorMode(HSB);
        let c = color(
            (360 + hue(col)*random(0.97, 1.03)) % 360, 
            constrain(saturation(col)*random(0.95, 1.05), 5, 75),
            constrain(brightness(col)*random(0.95, 1.05), 20, 95)
        );
        colorMode(RGB);
        c = color(red(c), green(c), blue(c), random(0.05, 0.20) * 255);
        cols.push(c);
    }

    noStroke();

    let subpts = 15;
    let subptRRange = [0.00075 * min(width, height), 0.0015 * min(width, height)];

    let normalStepSize = 0.0005 * min(width, height);
    let normalSteps = max(1, ceil(sz / normalStepSize));

    let dropChance = 0.40;
    let nDetail = 16 / min(width, height);
    let nOffset = 0.015 * min(width, height);
    noiseSeed(random(10000));

    for(let j = 0; j < normalSteps; j++) {
        let t = normalSteps == 1 ? 0.5 : j / (normalSteps - 1);
        let normalPath = [];

        for(let i = 0; i < pts.length; i++) {
            let pos = pts[i];
            let posLeft = [pos[0], pos[1]];
            let posRight = [pos[0], pos[1]];
            if(dirs.length > 0) {
                let dir = dirs[min(i, dirs.length - 1)];
                posLeft = [pos[0] - dir.y * sz, pos[1] + dir.x * sz];
                posRight = [pos[0] + dir.y * sz, pos[1] - dir.x * sz];
            }
            normalPath.push(lerpPos(posLeft, posRight, t));
        }

        let droppedPath = [normalPath[0]];
        for(let i = 1; i < normalPath.length - 1; i++) {
            if(random() < dropChance) continue;
            droppedPath.push(normalPath[i]);
        }
        if(normalPath.length > 1) {
            droppedPath.push(normalPath[normalPath.length - 1]);
        }

        droppedPath = droppedPath.map(p => {
            let n = noise(p[0] * nDetail, p[1] * nDetail);
            let a = map(n, 0, 1, -PI/6, PI/6);
            return [
                p[0] + cos(a) * nOffset,
                p[1] + sin(a) * nOffset
            ];
        });

        normalPath = chaikin(droppedPath, 2);

        normalPath = populatePts(normalPath, 0.0025 * min(width, height));

        for(let i = 0; i < normalPath.length; i++) {
            let posNormal = normalPath[i];
            posNormal = [
                posNormal[0] + randomGaussian(0, sz * jitter),
                posNormal[1] + randomGaussian(0, sz * jitter)
            ];

            for(let k = 0; k < subpts; k++) {
                let randomR = randomGaussian(0, sz * jitter);
                let randomAngle = random(TAU);

                let ellipseX = posNormal[0] + cos(randomAngle) * randomR;
                let ellipseY = posNormal[1] + sin(randomAngle) * randomR;

                if(random() < snapChance) {
                    ellipseX = round(ellipseX / snap) * snap;
                    ellipseY = round(ellipseY / snap) * snap;
                }

                if(!isOnScreen([ellipseX, ellipseY])) continue;

                fill(random(cols));
                circle(ellipseX, ellipseY, random(...subptRRange));
            }
        }
    }
}