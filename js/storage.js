/**
 * 数据存储管理模块
 * 负责与 localStorage 的交互，管理学生数据、签到记录和统计数据
 */

const StorageManager = {
    // 存储键名常量
    KEYS: {
        STUDENTS: 'attendance_students',
        RECORDS: 'attendance_records',
        STATISTICS: 'attendance_statistics'
    },

    // 初始化存储
    init() {
        this.ensureStorageExists();
        this.migrateOldData();
    },

    // 确保存储存在
    ensureStorageExists() {
        if (!localStorage.getItem(this.KEYS.STUDENTS)) {
            localStorage.setItem(this.KEYS.STUDENTS, JSON.stringify([]));
        }
        if (!localStorage.getItem(this.KEYS.RECORDS)) {
            localStorage.setItem(this.KEYS.RECORDS, JSON.stringify([]));
        }
        if (!localStorage.getItem(this.KEYS.STATISTICS)) {
            localStorage.setItem(this.KEYS.STATISTICS, JSON.stringify({}));
        }
    },

    // 数据迁移
    migrateOldData() {
        try {
            // 检查旧版本数据格式
            const oldStudents = localStorage.getItem('students');
            const oldRecords = localStorage.getItem('attendance_records');

            if (oldStudents && !localStorage.getItem(this.KEYS.STUDENTS)) {
                // 迁移学生数据
                console.log('迁移学生数据...');
                const students = JSON.parse(oldStudents);
                localStorage.setItem(this.KEYS.STUDENTS, JSON.stringify(students));
                localStorage.removeItem('students');
            }

            if (oldRecords && !localStorage.getItem(this.KEYS.RECORDS)) {
                // 迁移签到记录
                console.log('迁移签到记录...');
                const records = JSON.parse(oldRecords);
                // 更新记录格式（如果需要）
                const updatedRecords = records.map(record => ({
                    ...record,
                    studentId: record.studentId || record.id,
                    studentName: record.studentName || record.name,
                    timestamp: record.timestamp || record.time
                }));
                localStorage.setItem(this.KEYS.RECORDS, JSON.stringify(updatedRecords));
                localStorage.removeItem('attendance_records');
            }

            // 更新统计数据
            this.updateStatistics();
        } catch (e) {
            console.warn('数据迁移失败:', e);
        }
    },

    // 学生管理
    getStudents() {
        try {
            return JSON.parse(localStorage.getItem(this.KEYS.STUDENTS) || '[]');
        } catch (e) {
            console.error('Error parsing students data:', e);
            return [];
        }
    },

    saveStudents(students) {
        try {
            localStorage.setItem(this.KEYS.STUDENTS, JSON.stringify(students));
            return true;
        } catch (e) {
            console.error('Error saving students data:', e);
            return false;
        }
    },

    addStudent(student) {
        const students = this.getStudents();
        students.push(student);
        return this.saveStudents(students);
    },

    updateStudent(id, updates) {
        const students = this.getStudents();
        const index = students.findIndex(s => s.id === id);
        if (index !== -1) {
            students[index] = { ...students[index], ...updates };
            return this.saveStudents(students);
        }
        return false;
    },

    deleteStudent(id) {
        const students = this.getStudents();
        const filteredStudents = students.filter(s => s.id !== id);
        return this.saveStudents(filteredStudents);
    },

    // 签到记录管理
    getRecords(startDate = null, endDate = null) {
        try {
            let records = JSON.parse(localStorage.getItem(this.KEYS.RECORDS) || '[]');

            if (startDate || endDate) {
                records = records.filter(record => {
                    const recordDate = new Date(record.timestamp);
                    if (startDate && recordDate < new Date(startDate)) return false;
                    if (endDate && recordDate > new Date(endDate)) return false;
                    return true;
                });
            }

            return records;
        } catch (e) {
            console.error('Error parsing records data:', e);
            return [];
        }
    },

    addRecord(record) {
        const records = this.getRecords();
        records.unshift(record); // 添加到数组开头，最新的在前
        try {
            localStorage.setItem(this.KEYS.RECORDS, JSON.stringify(records));
            this.updateStatistics();
            return true;
        } catch (e) {
            console.error('Error saving record data:', e);
            return false;
        }
    },

    // 统计数据管理
    getStatistics() {
        try {
            return JSON.parse(localStorage.getItem(this.KEYS.STATISTICS) || '{}');
        } catch (e) {
            console.error('Error parsing statistics data:', e);
            return {};
        }
    },

    updateStatistics() {
        const students = this.getStudents();
        const records = this.getRecords();

        // 初始化统计数据
        const statistics = {
            totalStudents: students.length,
            totalRecords: records.length,
            presentCount: 0,
            lateCount: 0,
            absentCount: 0
        };

        // 统计签到状态
        records.forEach(record => {
            switch (record.status) {
                case 'present':
                    statistics.presentCount++;
                    break;
                case 'late':
                    statistics.lateCount++;
                    break;
                case 'absent':
                    statistics.absentCount++;
                    break;
            }
        });

        // 计算签到率
        if (statistics.totalRecords > 0) {
            statistics.attendanceRate = Math.round(
                (statistics.presentCount / statistics.totalRecords) * 100
            );
        } else {
            statistics.attendanceRate = 0;
        }

        // 保存统计数据
        localStorage.setItem(this.KEYS.STATISTICS, JSON.stringify(statistics));
        return statistics;
    },

    // 自动备份
    autoBackup() {
        const data = this.exportData();
        const backupKey = `${this.KEYS.STUDENTS}_backup_${Date.now()}`;
        localStorage.setItem(backupKey, JSON.stringify(data));

        // 只保留最近5个备份
        const allKeys = Object.keys(localStorage);
        const backupKeys = allKeys.filter(key => key.includes('_backup_'));
        if (backupKeys.length > 5) {
            backupKeys
                .sort()
                .slice(0, backupKeys.length - 5)
                .forEach(key => localStorage.removeItem(key));
        }
    },

    // 获取备份列表
    getBackupList() {
        const allKeys = Object.keys(localStorage);
        const backupKeys = allKeys.filter(key => key.includes('_backup_'))
            .sort()
            .reverse();

        return backupKeys.map(key => {
            const data = JSON.parse(localStorage.getItem(key));
            return {
                key,
                time: key.split('_backup_')[1],
                data
            };
        });
    },

    // 从备份恢复
    restoreFromBackup(backupKey) {
        try {
            const backupData = localStorage.getItem(backupKey);
            if (backupData) {
                const data = JSON.parse(backupData);
                return this.importData(data);
            }
            return false;
        } catch (e) {
            console.error('恢复备份失败:', e);
            return false;
        }
    },

    // 数据导出
    exportData() {
        const data = {
            students: this.getStudents(),
            records: this.getRecords(),
            statistics: this.getStatistics(),
            exportTime: new Date().toISOString(),
            version: '1.0'
        };
        return data;
    },

    // 数据导入
    importData(data) {
        try {
            // 验证数据格式
            if (!data.students || !data.records) {
                throw new Error('Invalid data format');
            }

            // 清除现有数据
            localStorage.clear();

            // 导入新数据
            localStorage.setItem(this.KEYS.STUDENTS, JSON.stringify(data.students));
            localStorage.setItem(this.KEYS.RECORDS, JSON.stringify(data.records));

            if (data.statistics) {
                localStorage.setItem(this.KEYS.STATISTICS, JSON.stringify(data.statistics));
            }

            this.init(); // 重新初始化
            return true;
        } catch (e) {
            console.error('Error importing data:', e);
            this.init(); // 恢复默认数据
            return false;
        }
    },

    // 清除所有数据
    clearAllData() {
        try {
            localStorage.clear();
            this.init();
            return true;
        } catch (e) {
            console.error('Error clearing data:', e);
            return false;
        }
    },

    // 获取最近签到记录
    getRecentRecords(limit = 10) {
        const records = this.getRecords();
        return records.slice(0, limit);
    },

    // 检查学生是否存在
    studentExists(id) {
        const students = this.getStudents();
        return students.some(s => s.id === id);
    },

    // 获取单个学生的签到记录
    getStudentRecords(studentId) {
        return this.getRecords().filter(r => r.studentId === studentId);
    }
};