console.log('🔍 详细调试 Bug2 - 水耗尽后增长情况');
console.log('='.repeat(70));

function runSimulationDebug(params, maxSteps = 500) {
    let hail = { diameter: 0.001, height: 7000, velocity: 0, mass: 0, cycles: 0 };
    const cloud = {
        baseTemp: params.cloud_base_temp,
        updraftStrength: params.updraft_strength,
        supercooledWater: params.supercooled_water,
        baseHeight: 2000,
        topHeight: 10000,
        remainingWater: params.supercooled_water
    };
    const deltaTime = 0.1;
    let wasAboveBase = true;

    let depletionStep = -1;
    let diamAtDep = 0;

    console.log('Step | Height | Diameter | Remaining Water | In Cloud | Note');
    console.log('-----|--------|----------|-----------------|----------|------');

    for (let step = 0; step < maxSteps; step++) {
        hail.mass = (4/3) * Math.PI * Math.pow(hail.diameter/2, 3) * 900;
        const g = 9.81;
        const airDensity = 1.225 * Math.exp(-hail.height / 8500);
        const dragCoeff = 0.47;
        const crossArea = Math.PI * Math.pow(hail.diameter/2, 2);
        const dragForce = 0.5 * airDensity * dragCoeff * crossArea * hail.velocity * Math.abs(hail.velocity);
        const gravityForce = hail.mass * g;
        let netForce = gravityForce - dragForce;

        let updraftAtHeight = 0;
        if (hail.height >= cloud.baseHeight && hail.height <= cloud.topHeight) {
            const midHeight = (cloud.baseHeight + cloud.topHeight) / 2;
            const heightFactor = 1 - Math.pow((hail.height - midHeight) / (midHeight - cloud.baseHeight), 2);
            updraftAtHeight = cloud.updraftStrength * Math.max(0, heightFactor);
        }

        if (updraftAtHeight > 1) {
            const effectiveUpdraftAccel = updraftAtHeight * 0.3;
            netForce -= effectiveUpdraftAccel * hail.mass;
        }

        const acceleration = netForce / hail.mass;
        hail.velocity += acceleration * deltaTime;
        hail.velocity = Math.max(-50, Math.min(50, hail.velocity));
        hail.height -= hail.velocity * deltaTime;

        const isInCloud = hail.height >= cloud.baseHeight && hail.height <= cloud.topHeight;
        let growthNote = '';
        if (isInCloud && cloud.remainingWater > 0.001) {
            const tempAtHeight = cloud.baseTemp - (hail.height - cloud.baseHeight) * 0.0065;
            if (tempAtHeight < 0) {
                const sweepVolume = crossArea * Math.abs(hail.velocity) * deltaTime;
                const waterMassCollected = sweepVolume * cloud.remainingWater * 0.1;
                
                const densityRatio = 900 / 1000;
                const volumeIncrease = waterMassCollected / densityRatio;
                const currentVolume = (4/3) * Math.PI * Math.pow(hail.diameter/2, 3);
                const newVolume = currentVolume + volumeIncrease;
                const oldDiam = hail.diameter;
                hail.diameter = Math.min(0.05, 2 * Math.pow(3 * newVolume / (4 * Math.PI), 1/3));
                
                cloud.remainingWater = Math.max(0, cloud.remainingWater - waterMassCollected * 1000);
                growthNote = `GROW ${((hail.diameter-oldDiam)*1000).toFixed(6)}mm`;
            }
        } else if (isInCloud && cloud.remainingWater <= 0.001) {
            growthNote = 'NO WATER';
        }

        if (hail.height < cloud.baseHeight && hail.velocity > 0) {
            const tempAtHeight = 15 + (2000 - hail.height) * 0.006;
            const baseTempEffect = (cloud.baseTemp + 20) / 20;
            const meltRate = tempAtHeight * baseTempEffect * Math.abs(hail.velocity) * 0.0000015;
            const oldDiam = hail.diameter;
            hail.diameter = Math.max(0.0001, hail.diameter - meltRate * deltaTime);
            if (hail.diameter < oldDiam) {
                growthNote = `MELT ${((oldDiam-hail.diameter)*1000).toFixed(6)}mm`;
            }
        }

        if (hail.height < cloud.baseHeight && wasAboveBase && hail.velocity > 0 && cloud.updraftStrength > 2) {
            hail.cycles++;
        }
        wasAboveBase = hail.height >= cloud.baseHeight;

        if (hail.height <= cloud.baseHeight && hail.velocity > 3 && cloud.updraftStrength > 2) {
            hail.velocity = -Math.min(cloud.updraftStrength * 0.8, 35);
            growthNote = 'BOUNCE';
        }

        if (hail.height > cloud.topHeight) {
            hail.height = cloud.topHeight;
            hail.velocity = 3;
        }

        if (depletionStep < 0 && cloud.remainingWater <= 0.001) {
            depletionStep = step;
            diamAtDep = hail.diameter;
            console.log(`${step.toString().padStart(4)} | ${hail.height.toFixed(1).padStart(6)} | ${(hail.diameter*1000).toFixed(4).padStart(8)} | ${cloud.remainingWater.toFixed(6).padStart(15)} | ${isInCloud ? 'Yes'.padStart(8) : 'No'.padStart(8)} | DEPLETED!`);
        }

        if (depletionStep >= 0 && step <= depletionStep + 20) {
            if (step !== depletionStep) {
                console.log(`${step.toString().padStart(4)} | ${hail.height.toFixed(1).padStart(6)} | ${(hail.diameter*1000).toFixed(4).padStart(8)} | ${cloud.remainingWater.toFixed(6).padStart(15)} | ${isInCloud ? 'Yes'.padStart(8) : 'No'.padStart(8)} | ${growthNote}`);
            }
        } else if (step % 10 === 0 && depletionStep < 0) {
            console.log(`${step.toString().padStart(4)} | ${hail.height.toFixed(1).padStart(6)} | ${(hail.diameter*1000).toFixed(4).padStart(8)} | ${cloud.remainingWater.toFixed(6).padStart(15)} | ${isInCloud ? 'Yes'.padStart(8) : 'No'.padStart(8)} | ${growthNote}`);
        }
    }
}

runSimulationDebug({ cloud_base_temp: -10, updraft_strength: 15, supercooled_water: 0.05 }, 100);