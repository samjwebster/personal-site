// Computational pipes

class CompPipe1 {
    // Simple banded noise
    constructor() {
        let smearMag = 5;
        let tMag = 0.5;
        this.noise = new NoiseModule(random() < 0.5 ? [1, smearMag, tMag] : [5, smearMag, tMag]);
        this.band = new BandModule();

        // Globals
        this.time = null;
    }

    update() {
        this.time = getTime();
    }

    comp(c) {
        let ctr_norm = this.noise.norm(c.ctr[0], c.ctr[1]);
        let n = this.noise.n([ctr_norm[0], ctr_norm[1], this.time]);
        let [band_t, band_id] = this.band.band(n);

        return [band_t, band_id];
    }
}

class CompPipe2 {
    constructor() {
        this.modfield = new ModfieldModule();

        // Globals
        this.time = null;
    }

    update() {
        this.time = getTime();
        this.modfield.phase = (this.time * 0.125) % 1;
    }

    comp(c) {
        let modValue = this.modfield.mod(c.ctr[0], c.ctr[1]);
        return [modValue];
    }
}

class CompPipe3 {
    // Uses a fieldgroup to offset the noise sampling position, then noise values are banded

    constructor() {
        // Modules and Variables
        let smearMag = random(3, 6);
        let tMag = 0.10;
        this.noise = new NoiseModule(random() < 0.5 ? [smearMag, 1.5, tMag] : [1.5, smearMag, tMag]);
        this.modfield = new ModfieldModule();
        this.band = new BandModule([0.08, 0.12], [0.25, 0.50]);
        this.leakage = new LeakageModule([0.1, 0.25]);

        this.offsetStrength = random(0.025, 0.075);

        this.ease = random([easeInQuart, easeOutQuart, easeInOutQuart]);

        // Globals
        this.time = null;
    }

    update() {
        // Global values used by all cells in each frame, to avoid recomputing on each cell
        this.time = getTime();
    }

    comp(c) {
        let modValue = this.modfield.mod(c.ctr[0], c.ctr[1]);
        let angle = (this.time * 0.1) * modValue * TAU;
        let c_norm = this.noise.norm(c.ctr[0], c.ctr[1]);
        let pos = [c_norm[0] + cos(angle) * this.offsetStrength, c_norm[1], this.time + sin(angle) * this.offsetStrength];
        let n = this.noise.n(pos);
        let [band_t, band_id] = this.band.band(n);

        band_t = this.leakage.leak(band_t, modValue);

        return [this.ease(band_t), band_id];
    }
}


class CompPipe4 {
    // Uses a fieldgroup to warp the noise sampling detail, then noise values are banded

    constructor() {
        // Modules and Variables
        let smearMag = random(3, 6);
        let tMag = 0.20;
        this.noise = new NoiseModule(random() < 0.5 ? [smearMag, 2.0, tMag] : [2.0, smearMag, tMag]);
        this.modfield = new ModfieldModule();
        this.band = new BandModule([0.10, 0.30], [0.25, 0.50]);
        this.leakage = new LeakageModule();

        this.ease = random([easeInQuart, easeOutQuart, easeInOutQuart]);
        
        // Globals
        this.time = null;
    }

    update() {
        // Global values used by all cells in each frame, to avoid recomputing on each cell
        this.time = getTime();
    }

    comp(c) {
        let modValue = (this.modfield.mod(c.ctr[0], c.ctr[1]) + this.time * 0.1) % 1;
        let c_norm = this.noise.norm(c.ctr[0], c.ctr[1]);
        let pos = [c_norm[0], c_norm[1], this.time];
        let dMult = map(modValue, 0, 1, 0.75, 1.25, true);
        let n = this.noise.n(pos, [dMult, dMult, dMult]);
        let [band_t, band_id] = this.band.band(n)

        band_t = this.leakage.leak(band_t, modValue);

        return [this.ease(band_t), band_id];
    }
} 

class CompPipe5 {
    constructor() {
        let smearMag = 3;
        let mags = (random() < 0.5) ? [1, smearMag, 0.25] : [smearMag, 1, 0.25];
        this.noise = new NoiseModule(mags);
        this.fg = new ModfieldModule();
        this.band = new BandModule([0.08, 0.12], [0.25, 0.50]);

        this.offStrength = random(5, 30);

        this.time = null;
        this.tDetail = 0.25;
        this.phase = random();

        this.leakage = new LeakageModule([0.25, 0.50]);

        this.modValueCache = {};
        this.modRateOfChange = 0.025; // Max rate of change for modvalue in an update

    }

    update() {
        this.time = getTime() * this.tDetail;
    }

    comp(c) {
        let ctr_norm = this.noise.norm(c.ctr[0], c.ctr[1]);
        let n = this.noise.n([ctr_norm[0], ctr_norm[1], this.time]);
        let [band_t, band_id] = this.band.band(n);

        let offAngle = (this.phase + this.time) + n * TAU;

        let offX = cos(offAngle) * this.offStrength * c.w;
        let offY = sin(offAngle) * this.offStrength * c.h;

        let modValue = this.fg.mod(c.ctr[0] + offX, c.ctr[1] + offY);

        let cacheKey = `${c.i},${c.j}`;
        if(!this.modValueCache[cacheKey]) {
            this.modValueCache[cacheKey] = modValue;
        } else {
            let curr = this.modValueCache[cacheKey];
            if(abs(modValue - curr) < this.modRateOfChange) {
                curr = modValue;
            } else {
                let dir = modValue > curr ? 1 : -1;
                curr += this.modRateOfChange * dir;
                curr = constrain(curr, 0, 1);
            }
            this.modValueCache[cacheKey] = curr;
            modValue = curr;
        }

        

        // modValue = this.leakage.leak(modValue, n);

        // let [modBand_t, modBand_id] = this.band.band(modValue);
        // return [modBand_t, modBand_id];

        return [modValue, band_id];
    }
}

class CompPipe6 {
    // Accumulate based on noise, rate limited by modfield
    constructor() {
        this.noise = new NoiseModule([0.5, 0.5, 0.25]);
        this.fg = new ModfieldModule();
        this.band = new BandModule([0.08, 0.12], [0.25, 0.50]);
        this.rate = 0.0025;

        this.leakage = new LeakageModule([0.025, 0.1]);

        this.cache = {};
        
        this.time = null;
        this.tDetail = 0.125;
        this.phase = random();
    }

    update() {
        this.time = getTime() * this.tDetail;
    }

    comp(c) {
        let ctr_norm = this.noise.norm(c.ctr[0], c.ctr[1]);
        let n = this.noise.n([ctr_norm[0], ctr_norm[1], this.time]);

        let modValue = max(0.05, this.fg.mod(c.ctr[0], c.ctr[1]));
        let cacheKey = `${c.i},${c.j}`;

        if(!this.cache[cacheKey]) {
            this.cache[cacheKey] = modValue * n;
        } else {
            let curr = this.cache[cacheKey];
            let dir = this.band.band(modValue)[1] % 2 == 0 ? 1 : -1
            curr += modValue * n * this.rate * dir;
            this.cache[cacheKey] = curr;
        }        

        let [band_t, band_id] = this.band.band(abs(this.cache[cacheKey]) % 1);

        band_t = this.leakage.leak(band_t, modValue);

        return [band_t, band_id];
    }
}

class CompPipe7 {
    constructor() {
        this.fg = new ModfieldModule();

        this.noise = new NoiseModule([1, 1, 0.25]);

        this.groupCount = floor(random(1, 10));

        this.ease = random([easeInQuart, easeOutQuart, easeInOutQuart]);

        this.samplePosCache = {};
        this.travelRate = one_mm;
        this.tDetail = 0.125;
    }

    update() {
        this.time = getTime();
    }

    comp(c) {
        let cacheKey = `${c.i},${c.j}`;
        let n;
        if(!this.samplePosCache[cacheKey]) {
            this.samplePosCache[cacheKey] = [c.ctr[0], c.ctr[1]];
            // Precompute a few steps to avoid all cells starting at their centers
            for(let i = 0; i < 10; i++) {
                let fauxTime = this.time - (10-i) * this.tDetail;
                let currPos = this.samplePosCache[cacheKey];
                let currPos_norm = this.noise.norm(currPos[0], currPos[1]);
                n = this.noise.n([currPos_norm[0], currPos_norm[1], fauxTime * this.tDetail]);
                let angle = n * TAU;
                let newPos = [currPos[0] + cos(angle) * this.travelRate, currPos[1] + sin(angle) * this.travelRate];
                this.samplePosCache[cacheKey] = newPos;
            }
        } else {
            let currPos = this.samplePosCache[cacheKey];
            let currPos_norm = this.noise.norm(currPos[0], currPos[1]);
            n = this.noise.n([currPos_norm[0], currPos_norm[1], this.time * this.tDetail]);
            let angle = n * TAU;
            let offset = [
                cos(angle) * this.travelRate * currPos[2],
                sin(angle) * this.travelRate * currPos[2]
            ];
            let newPos = [currPos[0] + offset[0], currPos[1] + offset[1]];
            this.samplePosCache[cacheKey] = newPos;
        }

        let samplePos = this.samplePosCache[cacheKey];
        let modValue = this.fg.mod(samplePos[0], samplePos[1]);
        this.samplePosCache[cacheKey].push(constrain(n, 0.01, 1.0)); // Prev noise affects rate of the next move

        let group = floor(n * this.groupCount);

        return [modValue, group];

    }
}

class CompPipe8 {
    constructor() {
        this.fg_travel = new ModfieldModule();
        this.fg_sample = new ModfieldModule();
        
        this.samplePosCache = {};
        this.travelRate = one_mm/4;
        this.tDetail = 0.125;
    }

    update() {
        this.time = getTime();
    }

    comp(c) {
        let cacheKey = `${c.i},${c.j}`;
        if(!this.samplePosCache[cacheKey]) {
            this.samplePosCache[cacheKey] = [c.ctr[0], c.ctr[1]];
        }

        let currPos = this.samplePosCache[cacheKey];

        let modValue_travel = this.fg_travel.mod(currPos[0], currPos[1]);

        let angle = modValue_travel * TAU;
        let offset = [
            cos(angle) * this.travelRate,
            sin(angle) * this.travelRate
        ];
        let newPos = [currPos[0] + offset[0], currPos[1] + offset[1]];
        this.samplePosCache[cacheKey] = newPos;

        let modValue_sample = this.fg_sample.mod(newPos[0], newPos[1]);

        return [modValue_sample];

    }

}

class CompPipe9 {
    // unfinished
    constructor() {
        this.fg = new ModfieldModule();
        this.noise = new NoiseModule([1, 1, 0.25]);
        this.time = null;

    }

    update() {
        this.time = getTime();
    }

    comp(c) {
        let ctr_norm = this.noise.norm(c.ctr[0], c.ctr[1]);
        let n = this.noise.n([ctr_norm[0], ctr_norm[1], this.time]);
        let modValue = this.fg.mod(c.ctr[0], c.ctr[1]);
    }
}
    
class CompPipe10 {
    // Smear noise with shifting details
    constructor() {
        let smearMag = 2;
        let tMag = 0.25;

        this.detailA = smearMag
        this.detailB = 0.25;
        this.swapPhase = 20;

        this.noise = new NoiseModule([1,1,tMag]);
        this.noise.nDetailX = this.detailA;
        this.noise.nDetailY = this.detailB;

        this.fg = new ModfieldModule();
        this.band = new BandModule([0.08, 0.12], [0.25, 0.50]);

        this.offStrength = random(5, 30);
        this.phase = random();

        this.modValueCache = {};
        this.modRateOfChange = 0.05; // Max rate of change for modvalue in an update

        // Globals
        this.time = null;
    }

    update() {
        this.time = getTime();

        let t = sin(this.time * TAU / this.swapPhase);
        this.noise.nDetailX = lerp(this.detailA, this.detailB, map(t, -1, 1, 0, 1));
        this.noise.nDetailY = lerp(this.detailB, this.detailA, map(t, -1, 1, 0, 1));

    }

    comp(c) {
        let ctr_norm = this.noise.norm(c.ctr[0], c.ctr[1]);
        let n = this.noise.n([ctr_norm[0], ctr_norm[1], this.time]);
        let [band_t, band_id] = this.band.band(n);

        let offAngle = (this.phase + this.time) + n * TAU;
        // if(random()>0.999)console.log(this.phase);

        let offX = cos(offAngle) * this.offStrength * c.w;
        let offY = sin(offAngle) * this.offStrength * c.h;

        let modValue = this.fg.mod(c.ctr[0] + offX, c.ctr[1] + offY);
        

        let cacheKey = `${c.i},${c.j}`;
        if(!this.modValueCache[cacheKey]) {
            this.modValueCache[cacheKey] = modValue;
        } else {
            let curr = this.modValueCache[cacheKey];
            if(abs(modValue - curr) < this.modRateOfChange) {
                curr = modValue;
            } else {
                let dir = modValue > curr ? 1 : -1;
                curr += this.modRateOfChange * dir;
                curr = constrain(curr, 0, 1);
            }
            this.modValueCache[cacheKey] = curr;
            modValue = curr;
        }

        

        // modValue = this.leakage.leak(modValue, n);

        // let [modBand_t, modBand_id] = this.band.band(modValue);
        // return [modBand_t, modBand_id];
        // console.log(modValue, band_id);

        return [modValue, band_id];
    }
}


// Computational modules
class NoiseModule {
    constructor(mags = [1, 1, 1]) {
        this.offset = [
            round(random(100, 1000)) * random([-1, 1]),
            round(random(100, 1000)) * random([-1, 1]),
            round(random(100, 1000)) * random([-1, 1])
        ];

        this.nDetailX = random(0.1, 0.9) * mags[0];
        this.nDetailY = random(0.1, 0.9) * mags[1];
        this.nDetailZ = random(0.1, 0.9) * mags[2];

        // this.normRes = 50 * one_mm;
        this.normRes = min(width, height) / 2;
    }

    norm(x, y) {
        return [x / this.normRes, y / this.normRes];
    }

    n([x, y, z], [xDetailMult, yDetailMult, zDetailMult]=[1,1,1]) {
        let n = noise(
            this.offset[0] + (x * this.nDetailX * xDetailMult),
            this.offset[1] + (y * this.nDetailY * yDetailMult),
            this.offset[2] + (z * this.nDetailZ * zDetailMult)
        );
        return map(n, 0.1, 0.9, 0, 1, true);
    }
}

class ModfieldModule {
    constructor() {
        let fg_ct = 5;

        let modAffect = 0.1;
        let fieldCount = 4;

        let modulatorOptions = {
                modAffect: modAffect,
                modulatorTypes: ["constant", "flippingConstant"],
        };

        let aggregatorOptions = {
            aggregatorTypes: [
                "average", "min", "max", "alternating"  
            ]   
        };

        this.fg = modfield.generateRandomFieldGroup({
            w: width, h: height, fieldOptions: {fieldTypes: ["line"]}});



        this.cache = {};

        this.phase = 0;
    }

    mod(x, y) {
        let modVal;
        if(this.cache[`${x},${y}`]) {
            modVal = this.cache[`${x},${y}`];
        } else {
            modVal = constrain(this.fg.mod([x, y]), 0, 1);
            this.cache[`${x},${y}`] = modVal;
        }
        return (modVal + this.phase) % 1;
    }
}

class BandModule {
    constructor(stepRange = [0.05, 0.25], padRange = [0.25, 0.50]) {
        this.step = random(stepRange[0], stepRange[1]);
        this.pad = random(padRange[0] * this.step, padRange[1] * this.step);
    }

    band(t) {
        let stepDist = t % this.step;

        let band = floor((t+this.pad/2) / this.step);

        let band_t;
        if(stepDist < this.pad) {
            band_t = map(stepDist, 0, this.pad, 1, 0);
        } else if (stepDist > this.step - this.pad) {
            band_t = map(stepDist, this.step - this.pad, this.step, 0, 1);
        } else {
            band_t = 0;
        }

        return [band_t, band];
    } 
}

class LeakageModule {
    constructor(amountRange = [0.025, 0.25]) {
        this.amount = random(0.025, 0.125);
        this.overflow = random() < 0.5;
    }

    leak(t, input) {
        t += (input * this.amount);
        if(this.overflow) {
            t %= 1;
        } else {
            t = constrain(t, 0, 1);
        }
        return t;
    }
}

// Keep at very bottom of file
let COMP_PIPES = [
    CompPipe1,
    CompPipe2,
    CompPipe3,
    CompPipe4,
    CompPipe5,
    CompPipe6,
    CompPipe7,
    CompPipe8,
    CompPipe9,
    CompPipe10,
];
