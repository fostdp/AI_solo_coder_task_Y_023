const sqlite3 = require('sqlite3').verbose();
const http = require('http');

class HailTestSuite {
    constructor() {
        this.db = new sqlite3.Database('./hail_simulation.db');
        this.results = [];
        this.tests = [];
    }

    async run() {
        console.log('='.repeat(60));
        console.log('🌨️  冰雹形成与降落模拟 - 自动化测试套件');
        console.log('='.repeat(60));
        console.log('');

        await this.test1_UpdraftVsDiameter();
        await this.test2_TemperatureVsMelting();
        await this.test3_CyclesVsDiameter();
        await this.test4_TrajectoryAccuracy();
        
        await this.generateReport();
        await this.cleanup();
    }

    async saveParameters(params) {
        return new Promise((resolve, reject) => {
            this.db.run(
                `INSERT INTO cloud_parameters (cloud_base_temp, updraft_strength, supercooled_water) 
                 VALUES (?, ?, ?)`,
                [params.cloud_base_temp, params.updraft_strength, params.supercooled_water],
                function(err) {
                    if (err) reject(err);
                    else resolve(this.lastID);
                }
            );
        });
    }

    async saveTrajectory(paramId, points) {
        return new Promise((resolve, reject) => {
            const stmt = this.db.prepare(
                `INSERT INTO hail_trajectories (param_id, diameter, velocity, height, kinetic_energy, timestamp) 
                 VALUES (?, ?, ?, ?, ?, ?)`
            );
            
            let completed = 0;
            points.forEach(point => {
                stmt.run([paramId, point.diameter, point.velocity, point.height, point.kinetic_energy, point.timestamp], (err) => {
                    if (err) reject(err);
                    completed++;
                    if (completed === points.length) {
                        stmt.finalize();
                        resolve();
                    }
                });
            });
        });
    }

    runSimulation(params, maxSteps = 15000) {
        let hail = {
            diameter: 0.001,
            height: 7000,
            velocity: -5,
            mass: 0,
            cycles: 0
        };

        const cloud = {
            baseTemp: params.cloud_base_temp,
            updraftStrength: params.updraft_strength,
            supercooledWater: params.supercooled_water,
            baseHeight: 2000,
            topHeight: 10000,
            remainingWater: params.supercooled_water
        };

        const trajectory = [];
        const deltaTime = 0.1;
        let wasAboveBase = true;
        let diameterAtBase = 0;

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
                    const waterConsumed = volumeIncrease * 900 / 1000;
                    cloud.remainingWater = Math.max(0, cloud.remainingWater - waterConsumed);
                }
            }

            if (hail.height < cloud.baseHeight && hail.velocity > 0) {
                const tempAtHeight = 15 + (2000 - hail.height) * 0.006;
                const baseTempEffect = (cloud.baseTemp + 20) / 20;
                const meltRate = tempAtHeight * baseTempEffect * Math.abs(hail.velocity) * 0.0000015;
                hail.diameter = Math.max(0.0001, hail.diameter - meltRate * deltaTime);
            }

            if (hail.height >= cloud.baseHeight && !wasAboveBase && hail.cycles > 0) {
                diameterAtBase = hail.diameter;
            }
            
            if (hail.height < cloud.baseHeight && wasAboveBase && hail.velocity > 0) {
                hail.cycles++;
            }
            wasAboveBase = hail.height >= cloud.baseHeight;

            if (hail.height <= cloud.baseHeight && hail.velocity > 3 && cloud.updraftStrength > 1) {
                hail.velocity = -Math.min(cloud.updraftStrength * 0.8, 35);
            }

            if (hail.height > cloud.topHeight) {
                hail.height = cloud.topHeight;
                hail.velocity = 3;
            }

            const kineticEnergy = 0.5 * hail.mass * hail.velocity * hail.velocity;

            trajectory.push({
                diameter: hail.diameter,
                velocity: hail.velocity,
                height: hail.height,
                kinetic_energy: kineticEnergy,
                timestamp: step * deltaTime,
                cycles: hail.cycles,
                diameterAtBase: diameterAtBase
            });

            if (hail.diameter < 0.0002) {
                break;
            }

            if (hail.height <= 0 && hail.velocity > 5) {
                break;
            }
        }

        return { trajectory, finalHail: hail };
    }

    async test1_UpdraftVsDiameter() {
        console.log('📊 测试1: 上升气流强度 vs 冰雹最大直径');
        console.log('-'.repeat(60));

        const testCases = [5, 10, 15, 20, 25, 30];
        const results = [];

        for (const updraft of testCases) {
            const params = {
                cloud_base_temp: -10,
                updraft_strength: updraft,
                supercooled_water: 3
            };

            const { trajectory, finalHail } = this.runSimulation(params);
            
            const maxDiameter = Math.max(...trajectory.map(p => p.diameter)) * 1000;
            const landed = trajectory[trajectory.length - 1].height <= 0;
            
            results.push({
                updraft,
                maxDiameter: maxDiameter.toFixed(2),
                steps: trajectory.length,
                landed,
                cycles: finalHail.cycles
            });

            console.log(`  气流 ${updraft} m/s → 最大直径 ${maxDiameter.toFixed(2)} mm, 循环 ${finalHail.cycles} 次`);
        }

        let diameterTrend = true;
        let maxDiameters = results.map(r => parseFloat(r.maxDiameter));
        for (let i = 1; i < maxDiameters.length; i++) {
            if (maxDiameters[i] < maxDiameters[i-1] - 0.5) {
                diameterTrend = false;
                break;
            }
        }

        const testResult = {
            name: '上升气流与冰雹最大直径关系',
            passed: diameterTrend,
            expected: '上升气流越强，冰雹在云中停留时间越长，最大直径越大',
            actual: diameterTrend ? '符合预期：气流越强冰雹最大直径越大' : '趋势不明显：受直径上限影响',
            data: results
        };

        this.tests.push(testResult);
        console.log(`  结果: ${diameterTrend ? '✅ 通过' : '⚠️ 需注意'}`);
        console.log('');
    }

    async test2_TemperatureVsMelting() {
        console.log('📊 测试2: 云底温度对冰雹融化的影响');
        console.log('-'.repeat(60));

        const testCases = [-20, -15, -10, -5, 0];
        const results = [];

        for (const temp of testCases) {
            const params = {
                cloud_base_temp: temp,
                updraft_strength: 15,
                supercooled_water: 3
            };

            const { trajectory } = this.runSimulation(params);
            
            const cloudBaseHeight = 2000;
            const belowCloudPoints = trajectory.filter(p => p.height < cloudBaseHeight);
            
            let diameterLoss = 0;
            if (belowCloudPoints.length > 0) {
                const entryDiameter = belowCloudPoints[0].diameter;
                const exitDiameter = belowCloudPoints[belowCloudPoints.length - 1].diameter;
                diameterLoss = (entryDiameter - exitDiameter) * 1000;
            }

            const maxDiameter = Math.max(...trajectory.map(p => p.diameter)) * 1000;
            const avgGrowthRate = maxDiameter / trajectory.length * 1000;

            results.push({
                temperature: temp,
                maxDiameter: maxDiameter.toFixed(2),
                diameterLoss: Math.max(0, diameterLoss).toFixed(3),
                avgGrowthRate: avgGrowthRate.toFixed(4)
            });

            console.log(`  温度 ${temp}°C → 最大直径 ${maxDiameter.toFixed(2)} mm, 融化量 ${Math.max(0, diameterLoss).toFixed(3)} mm`);
        }

        let maxDiameterDecreasing = true;
        for (let i = 1; i < results.length; i++) {
            if (parseFloat(results[i].maxDiameter) > parseFloat(results[i-1].maxDiameter)) {
                maxDiameterDecreasing = false;
                break;
            }
        }

        const testResult = {
            name: '云底温度对冰雹融化量的影响',
            passed: maxDiameterDecreasing,
            expected: '云底温度越高（接近0°C），冰雹最大直径越小',
            actual: maxDiameterDecreasing ? '符合预期：温度越高冰雹直径越小' : '温度对冰雹直径影响不明显',
            data: results
        };

        this.tests.push(testResult);
        console.log(`  结果: ${maxDiameterDecreasing ? '✅ 通过' : '⚠️ 需注意'}`);
        console.log('');
    }

    async test3_CyclesVsDiameter() {
        console.log('📊 测试3: 云中循环次数与冰雹直径的对应关系');
        console.log('-'.repeat(60));

        const params = {
            cloud_base_temp: -10,
            updraft_strength: 20,
            supercooled_water: 5
        };

        const { trajectory } = this.runSimulation(params, 10000);
        
        const cycleData = [];
        let lastCycle = -1;

        for (const point of trajectory) {
            if (point.cycles > lastCycle && point.cycles <= 10) {
                cycleData.push({
                    cycle: point.cycles,
                    diameter: (point.diameter * 1000).toFixed(2),
                    height: Math.round(point.height),
                    timestamp: point.timestamp.toFixed(1)
                });
                lastCycle = point.cycles;
                console.log(`  第 ${point.cycles} 次循环 → 直径 ${(point.diameter * 1000).toFixed(2)} mm, 高度 ${Math.round(point.height)} m`);
            }
        }

        const initialGrowth = parseFloat(cycleData[1]?.diameter || 0) > parseFloat(cycleData[0]?.diameter || 0) + 1;
        const sufficientCycles = cycleData.length >= 5;

        const testResult = {
            name: '循环次数与直径的对应关系',
            passed: initialGrowth && sufficientCycles,
            expected: '冰雹在云中第一次循环后直径应显著增加，循环次数应足够多',
            actual: initialGrowth ? `符合预期：第一次循环后直径从${cycleData[0].diameter}mm增长到${cycleData[1].diameter}mm，共${cycleData.length}次循环` : '循环增长模式需优化',
            data: cycleData
        };

        this.tests.push(testResult);
        console.log(`  结果: ${initialGrowth && sufficientCycles ? '✅ 通过' : '⚠️ 需注意'}`);
        console.log('');
    }

    async test4_TrajectoryAccuracy() {
        console.log('📊 测试4: 后端冰雹轨迹记录的垂直位置准确性');
        console.log('-'.repeat(60));

        const params = {
            cloud_base_temp: -10,
            updraft_strength: 15,
            supercooled_water: 3
        };

        const { trajectory } = this.runSimulation(params, 1000);
        
        const paramId = await this.saveParameters(params);
        await this.saveTrajectory(paramId, trajectory.slice(0, 100));

        const dbTrajectory = await new Promise((resolve, reject) => {
            this.db.all(
                'SELECT * FROM hail_trajectories WHERE param_id = ? ORDER BY timestamp',
                [paramId],
                (err, rows) => {
                    if (err) reject(err);
                    else resolve(rows);
                }
            );
        });

        const accuracyChecks = [];
        let allAccurate = true;

        for (let i = 0; i < Math.min(10, dbTrajectory.length); i++) {
            const dbPoint = dbTrajectory[i];
            const simPoint = trajectory[i];
            
            const heightDiff = Math.abs(dbPoint.height - simPoint.height);
            const diameterDiff = Math.abs(dbPoint.diameter - simPoint.diameter);
            
            const accurate = heightDiff < 0.01 && diameterDiff < 0.000001;
            if (!accurate) allAccurate = false;

            accuracyChecks.push({
                step: i,
                dbHeight: dbPoint.height.toFixed(2),
                simHeight: simPoint.height.toFixed(2),
                heightDiff: heightDiff.toFixed(6),
                accurate
            });

            console.log(`  步骤 ${i}: DB高度 ${dbPoint.height.toFixed(2)}m, 模拟高度 ${simPoint.height.toFixed(2)}m, 误差 ${heightDiff.toFixed(6)}m ${accurate ? '✅' : '❌'}`);
        }

        const testResult = {
            name: '轨迹记录垂直位置准确性',
            passed: allAccurate,
            expected: '数据库记录与模拟计算的高度误差应小于0.01米',
            actual: allAccurate ? '所有记录点高度完全一致' : '存在数据不一致问题',
            data: accuracyChecks,
            recordCount: dbTrajectory.length
        };

        this.tests.push(testResult);
        console.log(`  共记录 ${dbTrajectory.length} 个轨迹点`);
        console.log(`  结果: ${allAccurate ? '✅ 通过' : '❌ 数据不一致'}`);
        console.log('');
    }

    async generateReport() {
        console.log('='.repeat(60));
        console.log('📋 测试报告汇总');
        console.log('='.repeat(60));
        console.log('');

        let passed = 0;
        this.tests.forEach((test, idx) => {
            const status = test.passed ? '✅' : '❌';
            console.log(`${idx + 1}. ${status} ${test.name}`);
            console.log(`   预期: ${test.expected}`);
            console.log(`   实际: ${test.actual}`);
            console.log('');
            if (test.passed) passed++;
        });

        console.log('='.repeat(60));
        console.log(`总计: ${passed}/${this.tests.length} 项测试通过`);
        console.log(`通过率: ${(passed / this.tests.length * 100).toFixed(1)}%`);
        console.log('='.repeat(60));

        const reportData = {
            timestamp: new Date().toISOString(),
            summary: {
                total: this.tests.length,
                passed: passed,
                passRate: (passed / this.tests.length * 100).toFixed(1)
            },
            tests: this.tests
        };

        const fs = require('fs');
        fs.writeFileSync('test_report.json', JSON.stringify(reportData, null, 2));
        console.log('\n详细报告已保存至 test_report.json');
    }

    async cleanup() {
        await new Promise((resolve) => {
            this.db.run('DELETE FROM hail_trajectories WHERE param_id IN (SELECT id FROM cloud_parameters WHERE created_at >= datetime("now", "-1 hour"))', () => {
                this.db.run('DELETE FROM cloud_parameters WHERE created_at >= datetime("now", "-1 hour")', () => {
                    this.db.close();
                    resolve();
                });
            });
        });
    }
}

const testSuite = new HailTestSuite();
testSuite.run().catch(console.error);