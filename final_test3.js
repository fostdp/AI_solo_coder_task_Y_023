console.log('='.repeat(60));
console.log('🌨️  冰雹模拟 - Bug修复验证测试 (完整版)');
console.log('='.repeat(60));
console.log('');

function runSimulation(params, maxSteps = 15000) {
    let hail = { diameter: 0.005, height: 7000, velocity: 0, mass: 0, cycles: 0 };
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
                const tempFactor = Math.abs(tempAtHeight) / 15;
                const waterFactor = cloud.remainingWater / 5;
                const growthRate = tempFactor * waterFactor * Math.abs(hail.velocity) * 0.0000008;
                const diameterIncrease = growthRate * deltaTime;
                hail.diameter += diameterIncrease;
                hail.diameter = Math.min(0.05, hail.diameter);
                const volumeIncrease = (4/3) * Math.PI * (Math.pow(hail.diameter/2, 3) - Math.pow((hail.diameter - diameterIncrease)/2, 3));
                const waterConsumed = volumeIncrease * 900 / 1000 * 500;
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

console.log('🔍 Bug1验证: 上升气流=0时冰雹应自由下落');
console.log('-'.repeat(60));
const r1 = runSimulation({ cloud_base_temp: -10, updraft_strength: 0, supercooled_water: 3 }, 12000);
const fallDistance = 7000 - r1.hail.height;
console.log(`  模拟步数: ${r1.trajectory.length}`);
console.log(`  初始高度: 7000 m`);
console.log(`  最终高度: ${r1.hail.height.toFixed(1)} m`);
console.log(`  下落距离: ${fallDistance.toFixed(1)} m`);
console.log(`  最终速度: ${r1.hail.velocity.toFixed(2)} m/s`);
console.log(`  下落趋势: ${fallDistance > 500 ? '✅ 明显下落' : '❌ 几乎不动'}`);
console.log(`  零气流无反弹: ${r1.hail.cycles === 0 ? '✅ 无反弹' : '❌ 有异常反弹'}`);
const bug1Passed = fallDistance > 500 && r1.hail.cycles === 0;
console.log(`  结果: ${bug1Passed ? '✅ Bug1修复成功' : '❌ Bug1仍存在'}`);
console.log('');

console.log('🔍 Bug2验证: 过冷却水耗尽后冰雹应停止增长');
console.log('-'.repeat(60));
const r2 = runSimulation({ cloud_base_temp: -10, updraft_strength: 15, supercooled_water: 0.05 }, 8000);
let depletionStep = -1;
let diameterAtDepletion = 0;
let maxAfter = 0;
for (let i = 0; i < r2.trajectory.length; i++) {
    if (r2.trajectory[i].remainingWater <= 0.001 && depletionStep < 0) {
        depletionStep = i;
        diameterAtDepletion = r2.trajectory[i].diameter;
    }
    if (depletionStep >= 0) {
        maxAfter = Math.max(maxAfter, r2.trajectory[i].diameter);
    }
}
const growthAfter = maxAfter - diameterAtDepletion;
const negligible = growthAfter < 0.00005;
console.log(`  初始水量: 0.05 g/m³`);
console.log(`  耗尽步数: ${depletionStep}`);
console.log(`  耗尽时直径: ${(diameterAtDepletion * 1000).toFixed(4)} mm`);
console.log(`  耗尽后最大直径: ${(maxAfter * 1000).toFixed(4)} mm`);
console.log(`  耗尽后增长量: ${(growthAfter * 1000).toFixed(5)} mm`);
console.log(`  增长可忽略: ${negligible ? '✅' : '❌'}`);
const bug2Passed = depletionStep > 0 && negligible;
console.log(`  结果: ${bug2Passed ? '✅ Bug2修复成功' : '❌ Bug2仍存在'}`);
console.log('');

console.log('🔍 Bug3验证: 冰雹融化消失后轨迹应终止');
console.log('-'.repeat(60));
const r3 = runSimulation({ cloud_base_temp: 10, updraft_strength: 5, supercooled_water: 0.001 }, 10000);
const lastPoints = r3.trajectory.slice(-100);
const undergroundPoints = lastPoints.filter(p => p.height < 0).length;
console.log(`  模拟步数: ${r3.trajectory.length}`);
console.log(`  终止原因: ${r3.termination}`);
console.log(`  最终直径: ${(r3.hail.diameter * 1000).toFixed(4)} mm`);
console.log(`  最终高度: ${r3.hail.height.toFixed(1)} m`);
console.log(`  因融化终止: ${r3.termination === 'melted' ? '✅' : '❌'}`);
console.log(`  轨迹末端地下点: ${undergroundPoints}`);
const bug3Passed = r3.termination === 'melted' && undergroundPoints === 0;
console.log(`  结果: ${bug3Passed ? '✅ Bug3修复成功' : '❌ Bug3仍存在'}`);
console.log('');

console.log('='.repeat(60));
console.log('📋 测试结果汇总');
console.log('='.repeat(60));
console.log(`  Bug1 (零气流不下落): ${bug1Passed ? '✅ 修复' : '❌ 待修复'}`);
console.log(`  Bug2 (水耗尽仍增长): ${bug2Passed ? '✅ 修复' : '❌ 待修复'}`);
console.log(`  Bug3 (融化不终止): ${bug3Passed ? '✅ 修复' : '❌ 待修复'}`);
console.log('');
const passed = [bug1Passed, bug2Passed, bug3Passed].filter(x => x).length;
console.log(`  总计: ${passed}/3 个Bug已修复`);
if (passed === 3) {
    console.log('  🎉 所有Bug均已修复！');
}
console.log('='.repeat(60));