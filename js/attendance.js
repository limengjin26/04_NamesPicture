/**
 * 点名/签到逻辑模块
 * 负责管理点名流程和签到记录
 */

const AttendanceManager = {
    // 当前选中的学生
    selectedStudent: null,

    // 初始化点名管理器
    init() {
        this.bindEvents();
        this.loadAttendanceData();
    },

    // 绑定事件
    bindEvents() {
        // 绑定确认签到按钮
        document.getElementById('confirmBtn').addEventListener('click', () => {
            this.confirmAttendance();
        });

        // 绑定签到状态变化
        document.getElementById('attendanceStatus').addEventListener('change', () => {
            if (this.selectedStudent) {
                this.updateStudentDisplay(this.selectedStudent);
            }
        });
    },

    // 加载签到数据
    loadAttendanceData() {
        this.updateStudentList();
        this.updateStatistics();
        this.updateRecentRecords();
    },

    // 更新学生列表显示
    updateStudentList() {
        const students = StorageManager.getStudents();
        const studentList = document.getElementById('studentList');
        const studentCount = document.getElementById('studentCount');

        studentCount.textContent = `${students.length} 人`;

        if (students.length === 0) {
            studentList.innerHTML = '<div class="no-students">暂无学生数据</div>';
            return;
        }

        studentList.innerHTML = students.map(student => `
            <div class="student-item" data-id="${student.id}">
                <div class="student-name">${student.name}</div>
                <div class="student-info">
                    学号: ${student.id} | ${student.className || ''} | ${student.major || ''}
                </div>
            </div>
        `).join('');

        // 绑定学生项点击事件
        studentList.querySelectorAll('.student-item').forEach(item => {
            item.addEventListener('click', () => {
                const studentId = item.dataset.id;
                const student = students.find(s => s.id === studentId);
                if (student) {
                    this.selectStudent(student);
                }
            });
        });
    },

    // 选择学生
    selectStudent(student) {
        this.selectedStudent = student;

        // 更新UI显示
        document.getElementById('selectedStudent').textContent = student.name;

        // 更新学生列表高亮
        document.querySelectorAll('.student-item').forEach(item => {
            item.classList.remove('selected');
        });
        document.querySelector(`[data-id="${student.id}"]`).classList.add('selected');

        // 更新签到状态（检查最新记录）
        const latestRecord = this.getLatestRecord(student.id);
        if (latestRecord) {
            document.getElementById('attendanceStatus').value = latestRecord.status;
        } else {
            document.getElementById('attendanceStatus').value = 'present';
        }

        // 更新显示
        this.updateStudentDisplay(student);
    },

    // 更新学生显示信息
    updateStudentDisplay(student) {
        // 这里可以添加更多显示逻辑
        // 比如显示该学生的签到历史等
    },

    // 确认签到
    confirmAttendance() {
        if (!this.selectedStudent) {
            this.showMessage('请先选择一名学生', 'warning');
            return;
        }

        const status = document.getElementById('attendanceStatus').value;
        const record = {
            studentId: this.selectedStudent.id,
            studentName: this.selectedStudent.name,
            status: status,
            timestamp: new Date().toISOString()
        };

        // 保存签到记录
        const success = StorageManager.addRecord(record);
        if (success) {
            // 显示成功消息
            this.showMessage(`${this.selectedStudent.name} 已标记为 ${this.getStatusText(status)}`, 'success');

            // 更新统计
            this.updateStatistics();
            this.updateRecentRecords();

            // 重置选择
            this.selectedStudent = null;
            document.getElementById('selectedStudent').textContent = '-';
            document.querySelectorAll('.student-item').forEach(item => {
                item.classList.remove('selected');
            });
            document.getElementById('attendanceStatus').value = 'present';
        } else {
            this.showMessage('签到失败，请重试', 'error');
        }
    },

    // 获取状态文本
    getStatusText(status) {
        const statusMap = {
            'present': '正常',
            'late': '迟到',
            'absent': '缺席'
        };
        return statusMap[status] || status;
    },

    // 获取学生的最新签到记录
    getLatestRecord(studentId) {
        const records = StorageManager.getStudentRecords(studentId);
        return records.length > 0 ? records[0] : null;
    },

    // 更新统计信息
    updateStatistics() {
        const stats = StorageManager.updateStatistics();

        document.getElementById('totalStudents').textContent = stats.totalStudents || 0;
        document.getElementById('presentCount').textContent = stats.presentCount || 0;
        document.getElementById('lateCount').textContent = stats.lateCount || 0;
        document.getElementById('absentCount').textContent = stats.absentCount || 0;
        document.getElementById('attendanceRate').textContent = `${stats.attendanceRate || 0}%`;
    },

    // 更新最近签到记录
    updateRecentRecords() {
        const records = StorageManager.getRecentRecords();
        const container = document.getElementById('recentAttendance');

        if (records.length === 0) {
            container.innerHTML = '<div class="no-records">暂无签到记录</div>';
            return;
        }

        container.innerHTML = records.map(record => {
            const time = new Date(record.timestamp).toLocaleTimeString('zh-CN');
            const statusClass = record.status;

            return `
                <div class="recent-item ${statusClass}">
                    <div class="name">${record.studentName}</div>
                    <div class="time">${time} - ${this.getStatusText(record.status)}</div>
                </div>
            `;
        }).join('');
    },

    // 获取随机学生（用于点名）
    getRandomStudent() {
        const students = StorageManager.getStudents();
        if (students.length === 0) {
            return null;
        }

        // 使用概率模块获取随机学生
        const randomIndex = ProbabilityManager.getRandomIndex(students.length);
        return students[randomIndex];
    },

    // 获取指定学生的所有签到记录
    getStudentAttendanceHistory(studentId) {
        return StorageManager.getStudentRecords(studentId);
    },

    // 导出签到记录
    exportAttendanceRecords(startDate, endDate) {
        const students = StorageManager.getStudents();
        const records = StorageManager.getRecords(startDate, endDate);

        if (records.length === 0) {
            this.showMessage('没有可导出的记录', 'warning');
            return;
        }

        const csv = CSVHandler.exportRecords(records, students);
        const filename = `签到记录_${new Date().toLocaleDateString('zh-CN').replace(/\//g, '-')}.csv`;
        CSVHandler.downloadCSV(csv, filename);
        this.showMessage('签到记录已导出', 'success');
    },

    // 显示消息提示
    showMessage(message, type = 'info') {
        // 创建消息元素
        const messageEl = document.createElement('div');
        messageEl.className = `message message-${type}`;
        messageEl.textContent = message;

        // 添加到页面
        document.body.appendChild(messageEl);

        // 动画显示
        setTimeout(() => {
            messageEl.style.opacity = '1';
        }, 10);

        // 3秒后自动消失
        setTimeout(() => {
            messageEl.style.opacity = '0';
            setTimeout(() => {
                document.body.removeChild(messageEl);
            }, 300);
        }, 3000);
    },

    // 清除所有数据
    clearAllData() {
        if (confirm('确定要清除所有数据吗？此操作不可恢复！')) {
            const success = StorageManager.clearAllData();
            if (success) {
                this.loadAttendanceData();
                this.showMessage('数据已清除', 'success');
            } else {
                this.showMessage('清除数据失败', 'error');
            }
        }
    },

    // 获取今日签到统计
    getTodayStatistics() {
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const records = StorageManager.getRecords(today);
        const stats = {
            present: 0,
            late: 0,
            absent: 0
        };

        records.forEach(record => {
            stats[record.status]++;
        });

        return stats;
    }
};