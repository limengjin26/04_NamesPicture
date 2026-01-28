/**
 * 主应用模块
 * 负责初始化各个模块并协调它们之间的交互
 */

class ClassroomAttendanceApp {
    constructor() {
        // 初始化各个模块
        this.storage = StorageManager;
        this.csvHandler = CSVHandler;
        this.attendance = AttendanceManager;
        this.probability = ProbabilityManager;
        this.globe = GlobeManager;

        // 初始化状态
        this.isInitialized = false;
    }

    // 初始化应用
    init() {
        if (this.isInitialized) return;

        console.log('Initializing Classroom Attendance App...');

        // 初始化存储
        this.storage.init();

        // 初始化各个模块
        this.attendance.init();
        this.globe.init();

        // 绑定全局事件
        this.bindGlobalEvents();

        // 更新日期显示
        this.updateDateDisplay();

        // 每10秒更新一次时间
        setInterval(() => this.updateDateDisplay(), 10000);

        // 标记为已初始化
        this.isInitialized = true;

        console.log('Classroom Attendance App initialized successfully!');
    }

    // 绑定全局事件
    bindGlobalEvents() {
        // 导入按钮
        document.getElementById('importBtn').addEventListener('click', () => {
            document.getElementById('csvInput').click();
        });

        // CSV文件输入
        document.getElementById('csvInput').addEventListener('change', (e) => {
            this.handleCSVImport(e);
        });

        // 导出按钮
        document.getElementById('exportBtn').addEventListener('click', () => {
            this.handleExport();
        });

        // 清除数据按钮
        document.getElementById('clearBtn').addEventListener('click', () => {
            this.attendance.clearAllData();
        });

        // 点名按钮
        document.getElementById('rollCallBtn').addEventListener('click', () => {
            this.globe.startRollCall();
        });

        // 键盘快捷键
        document.addEventListener('keydown', (e) => {
            if (e.key === ' ' && !e.target.matches('input, textarea')) {
                e.preventDefault();
                this.globe.startRollCall();
            } else if (e.key === 'Enter' && this.attendance.selectedStudent) {
                e.preventDefault();
                this.attendance.confirmAttendance();
            }
        });
    }

    // 处理CSV导入
    async handleCSVImport(event) {
        const file = event.target.files[0];
        if (!file) return;

        try {
            // 显示加载状态
            event.target.disabled = true;
            event.target.textContent = '导入中...';

            // 读取并解析CSV
            const students = await this.csvHandler.readFromFile(file);

            // 验证数据
            const validation = this.csvHandler.validateCSVData(students);
            if (!validation.valid) {
                throw new Error('数据验证失败:\n' + validation.errors.join('\n'));
            }

            // 显示警告信息
            if (validation.warnings.length > 0) {
                console.warn('数据警告:\n' + validation.warnings.join('\n'));
            }

            // 保存学生数据
            const saved = this.storage.saveStudents(students);
            if (!saved) {
                throw new Error('保存学生数据失败');
            }

            // 更新界面
            this.attendance.loadAttendanceData();

            // 显示成功消息
            this.attendance.showMessage(`成功导入 ${students.length} 名学生`, 'success');

            // 清空文件输入
            event.target.value = '';

        } catch (error) {
            console.error('导入失败:', error);
            this.attendance.showMessage('导入失败: ' + error.message, 'error');
        } finally {
            event.target.disabled = false;
            event.target.textContent = '导入学生名单';
        }
    }

    // 处理导出
    handleExport() {
        // 显示导出选项
        const choice = prompt('请选择导出类型：\n1. 学生名单\n2. 签到记录\n3. 所有数据\n\n请输入1-3：');

        switch (choice) {
            case '1':
                this.exportStudents();
                break;
            case '2':
                this.exportRecords();
                break;
            case '3':
                this.exportAllData();
                break;
            default:
                this.attendance.showMessage('请输入有效选项', 'warning');
        }
    }

    // 导出学生名单
    exportStudents() {
        const students = this.storage.getStudents();
        if (students.length === 0) {
            this.attendance.showMessage('没有学生数据可导出', 'warning');
            return;
        }

        const csv = this.csvHandler.exportStudents(students);
        const filename = `学生名单_${new Date().toLocaleDateString('zh-CN').replace(/\//g, '-')}.csv`;
        this.csvHandler.downloadCSV(csv, filename);
        this.attendance.showMessage('学生名单已导出', 'success');
    }

    // 导出签到记录
    exportRecords() {
        const students = this.storage.getStudents();
        const records = this.storage.getRecords();
        const totalRecords = records.length;

        if (totalRecords === 0) {
            this.attendance.showMessage('没有签到记录可导出', 'warning');
            return;
        }

        // 询问是否选择日期范围
        const startDate = prompt('请输入开始日期（YYYY-MM-DD，留空则不限制）：');
        const endDate = prompt('请输入结束日期（YYYY-MM-DD，留空则不限制）：');

        let filteredRecords = records;
        if (startDate || endDate) {
            filteredRecords = this.storage.getRecords(startDate, endDate);
            if (filteredRecords.length === 0) {
                this.attendance.showMessage('指定日期范围内没有记录', 'warning');
                return;
            }
        }

        const csv = this.csvHandler.exportRecords(filteredRecords, students);
        const dateRange = startDate && endDate ?
            `${startDate}_至_${endDate}` :
            '全部';
        const filename = `签到记录_${dateRange}_${new Date().toLocaleDateString('zh-CN').replace(/\//g, '-')}.csv`;

        this.csvHandler.downloadCSV(csv, filename);
        this.attendance.showMessage(`导出 ${filteredRecords.length} 条记录`, 'success');
    }

    // 导出所有数据
    exportAllData() {
        const data = this.storage.exportData();
        const filename = `课堂点名数据_${new Date().toISOString().split('T')[0]}.json`;

        this.csvHandler.downloadJSON(data, filename);
        this.attendance.showMessage('所有数据已导出', 'success');
    }

    // 更新日期显示
    updateDateDisplay() {
        const now = new Date();
        const dateOptions = {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            weekday: 'long'
        };
        const timeOptions = {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
        };

        const dateStr = now.toLocaleDateString('zh-CN', dateOptions);
        const timeStr = now.toLocaleTimeString('zh-CN', timeOptions);

        const dateDisplay = document.getElementById('currentDate');
        dateDisplay.innerHTML = `
            <div>${dateStr}</div>
            <div style="font-size: 0.8em; color: #95a5a6;">${timeStr}</div>
        `;
    }

    // 获取应用状态
    getAppStatus() {
        return {
            isInitialized: this.isInitialized,
            studentsCount: this.storage.getStudents().length,
            recordsCount: this.storage.getRecords().length,
            globeState: this.globe.getGlobeState()
        };
    }

    // 显示关于信息
    showAbout() {
        alert(`课堂点名器 v1.0

功能特点：
• CSV学生名单导入/导出
• 随机点名系统
• 3D地球动画效果
• 签到记录管理
• 数据统计分析

快捷键：
• 空格键：开始点名
• 回车键：确认签到

© 2026 Classroom Attendance System`);
    }
}

// 创建应用实例并启动
const app = new ClassroomAttendanceApp();

// 等待DOM加载完成后初始化
document.addEventListener('DOMContentLoaded', () => {
    try {
        app.init();
        console.log('应用初始化成功');
    } catch (error) {
        console.error('应用初始化失败:', error);
        // 显示错误信息
        const errorDiv = document.createElement('div');
        errorDiv.style.cssText = `
            position: fixed;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            background: #e74c3c;
            color: white;
            padding: 20px;
            border-radius: 8px;
            z-index: 9999;
            font-family: monospace;
        `;
        errorDiv.innerHTML = `
            <h3>系统初始化失败</h3>
            <p>错误: ${error.message}</p>
            <p>请检查浏览器控制台获取详细信息</p>
        `;
        document.body.appendChild(errorDiv);
    }
});

// 全局错误处理
window.addEventListener('error', (event) => {
    console.error('全局错误:', event.error);
    // 可以在这里添加错误上报逻辑
});

// 未捕获的Promise错误处理
window.addEventListener('unhandledrejection', (event) => {
    console.error('未处理的Promise错误:', event.reason);
});

// 导出应用实例（用于调试）
window.ClassroomAttendanceApp = ClassroomAttendanceApp;
window.app = app;