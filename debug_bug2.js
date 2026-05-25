console.log('🔍 Debug Bug2: 检查水消耗情况');
console.log('-'.repeat(60));

function runSimulationDebug(params, maxSteps = 500) {
    let hail = { diameter: 0.005, height: 6000, velocity: 5, mass: 0, cycles: 0 };
    const cloud = {
        baseTemp: -10,
        updraftStrength: 20,
        supercooledWater: 0.5,
        baseHeight: 2000,
        topHeight: 10000,
        remainingWater: 0.5
    };
    const deltaTime = 0.1;
    let wasAboveBase = true;

    console.log('Step | Height | Diameter | Remaining Water | In Cloud');
    console.log('-----|--------|----------|-----------------|---------');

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
        if (isInCloud && cloud.remainingWater > 0) {
            const tempAtHeight = cloud.baseTemp - (hail.height - cloud.baseHeight) * 0.0065;
            if (tempAtHeight < 0) {
                const tempFactor = Math.abs(tempAtHeight) / 15;
                const waterFactor = cloud.remainingWater / 5;
                const growthRate = tempFactor * waterFactor * Math.abs(hail.velocity) * 0.0000008;
                const diameterIncrease = growthRate * deltaTime;
                hail.diameter += diameterIncrease;
                hail.diameter = Math.min(0.05, hail.diameter);
                const volumeIncrease = (4/3) * Math.PI * (Math.pow(hail.diameter/2, 3) - Math.pow((hail.diameter - diameterIncrease)/2, 3));
                const waterConsumed = volumeIncrease * 900 / 1000 * 1000;
                cloud.remainingWater = Math.max(0, cloud.remainingWater - waterConsumed);
            }
        }

        if (hail.height < cloud.baseHeight && hail.velocity > 0) {
            const tempAtHeight = 15 + (2000 - hail.height) * 0.006;
            const baseTempEffect = (cloud.baseTemp + 20) / 20;
            const meltRate = tempAtHeight * baseTempEffect * Math.abs(hail.velocity) * 0.0000015;
            hail.diameter = Math.max(0.0001, hail.diameter - meltRate * deltaTime);
        }

        if (hail.height < cloud.baseHeight && wasAboveBase && hail.velocity > 0 && cloud.updraftStrength > 2) {
            hail.cycles++;
        }
        wasAboveBase = hail.height >= cloud.baseHeight;

        if (hail.height <= cloud.baseHeight && hail.velocity > 3 && cloud.updraftStrength > 2) {
            hail.velocity = -Math.min(cloud.updraftStrength * 0.8, 35);
        }

        if (hail.height > cloud.topHeight) {
            hail.height = cloud.topHeight;
            hail.velocity = 3;
        }

        if (step % 20 === 0) {
            console.log(`${step.toString().padStart(4)} | ${hail.height.toFixed(1).padStart(6)} | ${(hail.diameter*1000).toFixed(3).padStart(8)} | ${cloud.remainingWater.toFixed(6).padStart(15)} | ${isInCloud ? 'Yes' : 'No'}`);
        }

        if (cloud.remainingWater <= 0.001) {
            console.log(`\n✅ 水在第 ${step} 步耗尽！`);
            return true;
        }
    }
    console.log(`\n❌ 模拟结束水仍剩余: ${cloud.remainingWater.toFixed(6)}`);
    return false;
}

const result = runSimulationDebug();
console.log('');
console.log(`Bug2修复: ${result ? '✅ 成功' : '❌ 失败'}`);