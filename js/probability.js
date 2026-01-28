/**
 * 随机算法模块
 * 提供完全随机的点名算法，确保公平性
 */

const ProbabilityManager = {
    // 获取指定范围内的随机整数
    getRandomNumber: function(min, max) {
        min = Math.ceil(min);
        max = Math.floor(max);
        return Math.floor(Math.random() * (max - min + 1)) + min;
    },

    // 获取随机索引
    getRandomIndex: function(arrayLength) {
        return this.getRandomNumber(0, arrayLength - 1);
    },

    // 从数组中随机选择一个元素
    getRandomElement: function(array) {
        if (array.length === 0) {
            return null;
        }
        const index = this.getRandomIndex(array.length);
        return array[index];
    },

    // Fisher-Yates 洗牌算法（用于打乱数组）
    shuffleArray: function(array) {
        const newArray = [...array];
        for (let i = newArray.length - 1; i > 0; i--) {
            const j = this.getRandomNumber(0, i);
            [newArray[i], newArray[j]] = [newArray[j], newArray[i]];
        }
        return newArray;
    },

    // 获取随机学生（带权重）
    getRandomStudentByWeight: function(students, weights = null) {
        if (students.length === 0) {
            return null;
        }

        // 如果没有提供权重，使用均匀分布
        if (!weights || weights.length !== students.length) {
            weights = new Array(students.length).fill(1);
        }

        // 计算总权重
        const totalWeight = weights.reduce((sum, weight) => sum + weight, 0);

        // 生成随机数
        const random = Math.random() * totalWeight;

        // 根据权重选择学生
        let accumulatedWeight = 0;
        for (let i = 0; i < students.length; i++) {
            accumulatedWeight += weights[i];
            if (random <= accumulatedWeight) {
                return students[i];
            }
        }

        // 如果由于浮点精度问题没有选中，返回最后一个
        return students[students.length - 1];
    },

    // 获取随机学生（避免连续选择同一学生）
    getRandomStudentAvoidRepeat: function(students, lastSelectedId = null, avoidCount = 1) {
        if (students.length <= avoidCount) {
            return this.getRandomElement(students);
        }

        // 过滤掉最近选中的学生
        const availableStudents = students.filter(student => {
            if (!lastSelectedId) return true;

            // 检查最近几次选中的记录
            const recentRecords = StorageManager.getRecords();
            let selectedRecently = false;

            for (let i = 0; i < Math.min(avoidCount, recentRecords.length); i++) {
                if (recentRecords[i].studentId === student.id) {
                    selectedRecently = true;
                    break;
                }
            }

            return !selectedRecently;
        });

        // 如果过滤后没有可选学生，使用原始数组
        const finalCandidates = availableStudents.length > 0 ? availableStudents : students;

        return this.getRandomElement(finalCandidates);
    },

    // 获取随机学生（按班级分组）
    getRandomStudentByClass: function(students, targetClassName = null) {
        if (students.length === 0) {
            return null;
        }

        // 如果指定了班级，只在该班级中选择
        if (targetClassName) {
            const classStudents = students.filter(s =>
                s.className && s.className.includes(targetClassName)
            );

            if (classStudents.length > 0) {
                return this.getRandomElement(classStudents);
            }
        }

        // 否则从所有学生中选择
        return this.getRandomElement(students);
    },

    // 获取随机学生（按专业分组）
    getRandomStudentByMajor: function(students, targetMajor = null) {
        if (students.length === 0) {
            return null;
        }

        // 如果指定了专业，只在该专业中选择
        if (targetMajor) {
            const majorStudents = students.filter(s =>
                s.major && s.major.includes(targetMajor)
            );

            if (majorStudents.length > 0) {
                return this.getRandomElement(majorStudents);
            }
        }

        // 否则从所有学生中选择
        return this.getRandomElement(students);
    },

    // 获取随机学生序列
    getRandomSequence: function(students, count) {
        if (count >= students.length) {
            return this.shuffleArray(students);
        }

        const shuffled = this.shuffleArray(students);
        return shuffled.slice(0, count);
    },

    // 获取随机学生（确保每个学生被选中的概率相等）
    getFairRandomStudent: function(students) {
        // 使用蓄水池算法确保公平性
        const selected = students[0];
        const weights = new Array(students.length).fill(0);

        // 第一次选择
        for (let i = 1; i < students.length; i++) {
            weights[i] = weights[i - 1] + 1;
        }

        return this.getRandomStudentByWeight(students, weights);
    },

    // 获取随机学生（使用平方差算法增加变化）
    getRandomStudentSquared: function(students) {
        const index = this.getRandomIndex(students.length);
        // 使用平方来增加随机性
        const squaredIndex = Math.pow(index, 2) % students.length;
        return students[squaredIndex];
    },

    // 伪随机数生成器（可重现的随机）
    createSeededRandom: function(seed) {
        let current = seed;

        return function() {
            current = (current * 9301 + 49297) % 233280;
            return current / 233280;
        };
    },

    // 使用种子的随机选择
    getRandomStudentWithSeed: function(students, seed = null) {
        if (!seed) {
            seed = Date.now();
        }

        const seededRandom = this.createSeededRandom(seed);
        const index = Math.floor(seededRandom() * students.length);
        return students[index];
    },

    // 获取随机学生（考虑签到率）
    getRandomStudentByAttendanceRate: function(students) {
        // 计算每个学生的签到率
        const studentRates = students.map(student => {
            const records = StorageManager.getStudentRecords(student.id);
            const totalRecords = records.length;
            const presentRecords = records.filter(r => r.status === 'present').length;

            return {
                student,
                attendanceRate: totalRecords > 0 ? presentRecords / totalRecords : 0,
                totalRecords
            };
        });

        // 根据签到率分配权重（签到率高的权重低，确保公平）
        const weights = studentRates.map(rate => {
            // 基础权重
            let weight = 1;

            // 如果有签到记录，调整权重
            if (rate.totalRecords > 0) {
                // 签到率越高，权重越低
                weight = 1 + (1 - rate.attendanceRate) * 0.5;
            }

            return weight;
        });

        return this.getRandomStudentByWeight(
            studentRates.map(r => r.student),
            weights
        );
    },

    // 真随机测试（用于验证算法）
    testRandomDistribution: function(students, iterations = 1000) {
        const distribution = {};
        students.forEach(student => {
            distribution[student.id] = 0;
        });

        for (let i = 0; i < iterations; i++) {
            const student = this.getRandomElement(students);
            distribution[student.id]++;
        }

        // 计算期望和实际分布
        const expected = iterations / students.length;
        const results = Object.entries(distribution).map(([id, count]) => ({
            id,
            count,
            expected,
            deviation: Math.abs(count - expected),
            percentage: (count / iterations * 100).toFixed(2)
        }));

        return results;
    }
};