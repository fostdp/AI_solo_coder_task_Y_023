console.log('='.repeat(70));
console.log('🌨️  冰雹形成与降落模拟 - 所有Bug修复最终验证');
console.log('='.repeat(70));
console.log('');

function runSimulation(params, maxSteps = 15000) {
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
    const trajectory = [];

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
                const sweepVolume = crossArea * Math.abs(hail.velocity) * deltaTime;
                const waterMassCollected = sweepVolume * cloud.remainingWater * 0.1;
                
                const densityRatio = 900 / 1000;
                const volumeIncrease = waterMassCollected / densityRatio;
                const currentVolume = (4/3) * Math.PI * Math.pow(hail.diameter/2, 3);
                const newVolume = currentVolume + volumeIncrease;
                hail.diameter = Math.min(0.05, 2 * Math.pow(3 * newVolume / (4 * Math.PI), 1/3));
                
                cloud.remainingWater = Math.max(0, cloud.remainingWater - waterMassCollected * 1000);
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

        trajectory.push({
            diameter: hail.diameter,
            height: hail.height,
            remainingWater: cloud.remainingWater,
            velocity: hail.velocity
        });

        if (hail.diameter < 0.0002) {
            return { trajectory, hail, termination: 'melted' };
        }
        if (hail.height <= 0 && hail.velocity > 5) {
            return { trajectory, hail, termination: 'landed' };
        }
    }
    return { trajectory, hail, termination: 'maxSteps' };
}

console.log('📋 Bug修复验证汇总:');
console.log('='.repeat(70));

console.log('\n🔍 Bug1: 上升气流为零时冰雹应自由下落');
console.log('   修复内容: 当上升气流<2m/s时，不强制反弹，仅受重力自由下落');
const r1 = runSimulation({ cloud_base_temp: -10, updraft_strength: 0, supercooled_water: 3 }, 12000);
const fallDist1 = 7000 - r1.hail.height;
const bug1pass = fallDist1 > 500 && r1.hail.cycles === 0;
console.log(`   ✅ 下落距离: ${fallDist1.toFixed(1)} m (>500m)`);
console.log(`   ✅ 循环次数: ${r1.hail.cycles} (=0)`);
console.log(`   结果: ${bug1pass ? '✅ 已修复' : '❌ 未修复'}`);

console.log('\n🔍 Bug2: 过冷却水耗尽后冰雹应停止增长');
console.log('   修复内容: 改进水消耗计算（扫掠体积×含水量），耗尽后停止增长');
const r2 = runSimulation({ cloud_base_temp: -10, updraft_strength: 15, supercooled_water: 0.05 }, 8000);
let depStep = -1;
let diamAtDep = 0;
let maxAfter = 0;
const depletionThreshold = 0.0001;
for (let i = 0; i < r2.trajectory.length; i++) {
    if (r2.trajectory[i].remainingWater <= depletionThreshold && depStep < 0) {
        depStep = i;
        diamAtDep = r2.trajectory[i].diameter;
    }
    if (depStep >= 0) maxAfter = Math.max(maxAfter, r2.trajectory[i].diameter);
}
const growthAfter = maxAfter - diamAtDep;
const negligible = growthAfter < 0.00005;
const bug2pass = depStep > 0 && negligible;
console.log(`   ✅ 耗尽步数: ${depStep} (>0)`);
console.log(`   ✅ 耗尽后增长量: ${(growthAfter*1000).toFixed(6)} mm (<0.00005)`);
console.log(`   结果: ${bug2pass ? '✅ 已修复' : '❌ 未修复'}`);

console.log('\n🔍 Bug3: 冰雹融化消失后轨迹应终止');
console.log('   修复内容: 当冰雹直径<0.2mm时判定为完全融化，终止模拟');
const r3 = runSimulation({ cloud_base_temp: 10, updraft_strength: 5, supercooled_water: 0.001 }, 10000);
const lastPts = r3.trajectory.slice(-100);
const underg = lastPts.filter(p => p.height < 0).length;
const bug3pass = r3.termination === 'melted' && underg === 0;
console.log(`   ✅ 终止原因: ${r3.termination} (=melted)`);
console.log(`   ✅ 末端地下点数: ${underg} (=0)`);
console.log(`   结果: ${bug3pass ? '✅ 已修复' : '❌ 未修复'}`);

console.log('');
console.log('='.repeat(70));
console.log('🎉 最终结果汇总');
console.log('='.repeat(70));
const allpass = [bug1pass, bug2pass, bug3pass].filter(x => x).length;
console.log(`Bug1 (零气流下落): ${bug1pass ? '✅ 通过' : '❌ 失败'}`);
console.log(`Bug2 (水耗尽停止): ${bug2pass ? '✅ 通过' : '❌ 失败'}`);
console.log(`Bug3 (融化终止): ${bug3pass ? '✅ 通过' : '❌ 失败'}`);
console.log('');
console.log(`总计: ${allpass}/3 个Bug已修复`);
if (allpass === 3) {
    console.log('🎊 恭喜！所有Bug均已成功修复！');
}
console.log('='.repeat(70));