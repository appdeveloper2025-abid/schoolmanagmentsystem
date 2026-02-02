// AIMS - Database Management System (LocalStorage) - FIXED VERSION
class AIMSDatabase {
    constructor() {
        this.dbName = 'AIMS_DB';
        this.init();
    }

    // Initialize database structure - FIXED
    init() {
        const existingDB = this.getDB();
        if (!existingDB) {
            console.log('🔄 Initializing new database...');
            const initialDB = {
                version: '1.0',
                lastUpdated: new Date().toISOString(),
                students: [],
                finances: {
                    income: [],
                    expenses: [],
                    totalIncome: 0,
                    totalExpenses: 0
                },
                users: [
                    {
                        id: 'USER' + Date.now(),
                        name: 'Administrator',
                        username: 'admin',
                        password: 'admin123', // Change this in production!
                        email: 'admin@school.com',
                        role: 'admin',
                        createdAt: new Date().toISOString(),
                        isActive: true,
                        lastLogin: null
                    }
                ],
                settings: {
                    schoolName: 'My School',
                    currency: 'PKR',
                    academicYear: new Date().getFullYear(),
                    feeReminderDays: 7,
                    defaultMonthlyFee: 2000,
                    lateFeePenalty: 5,
                    feeDueDate: 10,
                    classFees: {
                        'Nursery': 1500,
                        'LKG': 1800,
                        'UKG': 2000,
                        'Class 1': 2200,
                        'Class 2': 2400,
                        'Class 3': 2600,
                        'Class 4': 2800,
                        'Class 5': 3000,
                        'Class 6': 3200,
                        'Class 7': 3400,
                        'Class 8': 3600,
                        'Class 9': 3800,
                        'Class 10': 4000,
                        'Class 11': 4500,
                        'Class 12': 5000
                    }
                },
                backups: []
            };
            this.setDB(initialDB);
            console.log('✅ Database initialized with default admin user');
        } else {
            console.log('✅ Database loaded successfully');
        }
    }

    // Get entire database
    getDB() {
        try {
            const db = localStorage.getItem(this.dbName);
            return db ? JSON.parse(db) : null;
        } catch (error) {
            console.error('Error reading database:', error);
            return null;
        }
    }

    // Save entire database
    setDB(data) {
        try {
            data.lastUpdated = new Date().toISOString();
            localStorage.setItem(this.dbName, JSON.stringify(data));
            console.log('💾 Database saved successfully');
            
            // Trigger live update event
            if (typeof PWAManager !== 'undefined') {
                PWAManager.triggerUpdate('aims_database', data.lastUpdated);
            }
            
            return true;
        } catch (error) {
            console.error('Error saving database:', error);
            return false;
        }
    }

    // Update database partially
    updateDB(updates) {
        const db = this.getDB();
        if (db) {
            const updatedDB = { ...db, ...updates };
            return this.setDB(updatedDB);
        }
        return false;
    }

    // STUDENT OPERATIONS

    // Generate unique student ID
    generateStudentId() {
        const db = this.getDB();
        const year = new Date().getFullYear().toString().slice(-2);
        const lastId = db.students.length > 0 ? 
            Math.max(...db.students.map(s => {
                const idNum = parseInt(s.id.slice(-4));
                return isNaN(idNum) ? 0 : idNum;
            })) : 0;
        const nextId = (lastId + 1).toString().padStart(4, '0');
        return `STU${year}${nextId}`;
    }

    // Add new student - FIXED with better error handling
    addStudent(studentData) {
        try {
            const db = this.getDB();
            if (!db) {
                console.error('❌ Database not available');
                return null;
            }

            const newStudent = {
                id: this.generateStudentId(),
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
                ...studentData,
                feeHistory: [],
                totalFeesSubmitted: 0,
                remainingFees: parseFloat(studentData.monthlyFee) || 0,
                // Academic records structure
                academicRecords: {
                    currentYear: new Date().getFullYear(),
                    semesters: {
                        'Semester 1': { subjects: {}, totalMarks: 0, obtainedMarks: 0, percentage: 0, grade: '', status: 'pending' },
                        'Semester 2': { subjects: {}, totalMarks: 0, obtainedMarks: 0, percentage: 0, grade: '', status: 'pending' },
                        'Semester 3': { subjects: {}, totalMarks: 0, obtainedMarks: 0, percentage: 0, grade: '', status: 'pending' }
                    },
                    overallPerformance: { totalMarks: 0, obtainedMarks: 0, percentage: 0, grade: '', rank: 0 }
                }
            };

            console.log('👨‍🎓 Adding new student:', newStudent);

            db.students.push(newStudent);
            const success = this.setDB(db);
            
            if (success) {
                console.log('✅ Student added successfully:', newStudent.id);
                
                // Trigger live update for students
                if (typeof PWAManager !== 'undefined') {
                    PWAManager.triggerUpdate('aims_students', newStudent.id);
                }
                
                return newStudent;
            } else {
                console.error('❌ Failed to save student');
                return null;
            }
        } catch (error) {
            console.error('❌ Error adding student:', error);
            return null;
        }
    }

    // Get all students
    getStudents() {
        const db = this.getDB();
        return db ? db.students : [];
    }

    // Get student by ID
    getStudentById(id) {
        const db = this.getDB();
        return db ? db.students.find(student => student.id === id) : null;
    }

    // Update student
    updateStudent(id, updates) {
        const db = this.getDB();
        if (db) {
            const index = db.students.findIndex(student => student.id === id);
            if (index !== -1) {
                db.students[index] = {
                    ...db.students[index],
                    ...updates,
                    updatedAt: new Date().toISOString()
                };
                const success = this.setDB(db);
                
                if (success && typeof PWAManager !== 'undefined') {
                    PWAManager.triggerUpdate('aims_students', id);
                }
                
                return success;
            }
        }
        return false;
    }

    // Delete student
    deleteStudent(id) {
        const db = this.getDB();
        if (db) {
            db.students = db.students.filter(student => student.id !== id);
            return this.setDB(db);
        }
        return false;
    }

    // Search students
    searchStudents(query) {
        const students = this.getStudents();
        if (!query) return students;

        const lowerQuery = query.toLowerCase();
        return students.filter(student => 
            student.name.toLowerCase().includes(lowerQuery) ||
            (student.fatherName && student.fatherName.toLowerCase().includes(lowerQuery)) ||
            student.class.toLowerCase().includes(lowerQuery) ||
            student.id.toLowerCase().includes(lowerQuery)
        );
    }

    // FEE MANAGEMENT

    // Submit fee payment
    submitFee(studentId, amount, month, year = new Date().getFullYear()) {
        const db = this.getDB();
        if (db) {
            const student = db.students.find(s => s.id === studentId);
            if (student) {
                const feeRecord = {
                    id: `FEE${Date.now()}`,
                    studentId,
                    amount: parseFloat(amount),
                    month,
                    year,
                    submittedAt: new Date().toISOString(),
                    status: 'paid'
                };

                // Initialize feeHistory if it doesn't exist
                if (!student.feeHistory) {
                    student.feeHistory = [];
                }

                student.feeHistory.push(feeRecord);
                student.totalFeesSubmitted = (student.totalFeesSubmitted || 0) + parseFloat(amount);
                student.remainingFees = Math.max(0, (student.monthlyFee || 0) - student.totalFeesSubmitted);
                student.updatedAt = new Date().toISOString();

                // Update finance records
                const incomeRecord = {
                    ...feeRecord,
                    type: 'fee',
                    description: `Fee payment - ${student.name} (${studentId})`
                };

                if (!db.finances.income) {
                    db.finances.income = [];
                }
                db.finances.income.push(incomeRecord);
                db.finances.totalIncome = (db.finances.totalIncome || 0) + parseFloat(amount);

                const success = this.setDB(db);
                
                if (success && typeof PWAManager !== 'undefined') {
                    PWAManager.triggerUpdate('aims_fees', studentId);
                }
                
                return success;
            }
        }
        return false;
    }

    // FINANCE OPERATIONS

    // Add income record
    addIncome(incomeData) {
        const db = this.getDB();
        if (db) {
            const incomeRecord = {
                id: `INC${Date.now()}`,
                ...incomeData,
                createdAt: new Date().toISOString(),
                type: incomeData.type || 'other'
            };

            if (!db.finances.income) {
                db.finances.income = [];
            }

            db.finances.income.push(incomeRecord);
            db.finances.totalIncome = (db.finances.totalIncome || 0) + parseFloat(incomeData.amount);
            return this.setDB(db);
        }
        return false;
    }

    // Add expense record
    addExpense(expenseData) {
        const db = this.getDB();
        if (db) {
            const expenseRecord = {
                id: `EXP${Date.now()}`,
                ...expenseData,
                createdAt: new Date().toISOString(),
                type: expenseData.type || 'other'
            };

            if (!db.finances.expenses) {
                db.finances.expenses = [];
            }

            db.finances.expenses.push(expenseRecord);
            db.finances.totalExpenses = (db.finances.totalExpenses || 0) + parseFloat(expenseData.amount);
            return this.setDB(db);
        }
        return false;
    }

    // Delete income record
    deleteIncome(incomeId) {
        const db = this.getDB();
        if (db && db.finances.income) {
            const incomeIndex = db.finances.income.findIndex(income => income.id === incomeId);
            if (incomeIndex !== -1) {
                const deletedIncome = db.finances.income[incomeIndex];
                db.finances.income.splice(incomeIndex, 1);
                db.finances.totalIncome = (db.finances.totalIncome || 0) - parseFloat(deletedIncome.amount);
                return this.setDB(db);
            }
        }
        return false;
    }

    // Delete expense record
    deleteExpense(expenseId) {
        const db = this.getDB();
        if (db && db.finances.expenses) {
            const expenseIndex = db.finances.expenses.findIndex(expense => expense.id === expenseId);
            if (expenseIndex !== -1) {
                const deletedExpense = db.finances.expenses[expenseIndex];
                db.finances.expenses.splice(expenseIndex, 1);
                db.finances.totalExpenses = (db.finances.totalExpenses || 0) - parseFloat(deletedExpense.amount);
                return this.setDB(db);
            }
        }
        return false;
    }

    // Get financial summary
    getFinancialSummary() {
        const db = this.getDB();
        if (db) {
            return {
                totalIncome: db.finances.totalIncome || 0,
                totalExpenses: db.finances.totalExpenses || 0,
                balance: (db.finances.totalIncome || 0) - (db.finances.totalExpenses || 0),
                incomeRecords: db.finances.income || [],
                expenseRecords: db.finances.expenses || []
            };
        }
        return {
            totalIncome: 0,
            totalExpenses: 0,
            balance: 0,
            incomeRecords: [],
            expenseRecords: []
        };
    }

    // USER MANAGEMENT

    // Add user (admin/manager)
    addUser(userData) {
        const db = this.getDB();
        if (db) {
            // Check if user already exists
            const existingUser = db.users.find(user => user.username === userData.username);
            if (existingUser) {
                return { success: false, message: 'Username already exists' };
            }

            const newUser = {
                id: `USER${Date.now()}`,
                ...userData,
                createdAt: new Date().toISOString(),
                isActive: true,
                lastLogin: null
            };

            if (!db.users) {
                db.users = [];
            }

            db.users.push(newUser);
            return this.setDB(db) ? 
                { success: true, user: newUser } : 
                { success: false, message: 'Failed to create user' };
        }
        return { success: false, message: 'Database error' };
    }

    // Authenticate user
    authenticateUser(username, password) {
        const db = this.getDB();
        if (db && db.users) {
            const user = db.users.find(u => 
                u.username === username && u.isActive === true
            );

            if (user) {
                // In a real app, you'd use proper password hashing
                // For demo purposes, we're using simple comparison
                if (user.password === password) {
                    // Update last login
                    user.lastLogin = new Date().toISOString();
                    this.setDB(db);
                    
                    return { 
                        success: true, 
                        user: { 
                            id: user.id,
                            name: user.name,
                            username: user.username,
                            email: user.email,
                            role: user.role,
                            lastLogin: user.lastLogin
                        } 
                    };
                }
            }
        }
        return { success: false, message: 'Invalid username or password' };
    }

    // SETTINGS MANAGEMENT

    // Update settings
    updateSettings(newSettings) {
        const db = this.getDB();
        if (db) {
            db.settings = { ...db.settings, ...newSettings };
            return this.setDB(db);
        }
        return false;
    }

    // Update class fees and recalculate student fees
    updateClassFees(classFees) {
        const db = this.getDB();
        if (db) {
            // Update settings
            db.settings.classFees = classFees;
            
            // Update existing students' monthly fees based on new class fees
            db.students.forEach(student => {
                if (classFees[student.class]) {
                    const oldFee = student.monthlyFee;
                    const newFee = classFees[student.class];
                    student.monthlyFee = newFee;
                    
                    // Adjust remaining fees
                    const feesDifference = newFee - oldFee;
                    student.remainingFees = (student.remainingFees || 0) + feesDifference;
                    student.updatedAt = new Date().toISOString();
                }
            });
            
            return this.setDB(db);
        }
        return false;
    }

    // Get settings
    getSettings() {
        const db = this.getDB();
        return db ? db.settings : null;
    }

    // Get class fee from settings
    getClassFee(className) {
        const settings = this.getSettings();
        return settings?.classFees?.[className] || settings?.defaultMonthlyFee || 2000;
    }

    // BACKUP & RESTORE

    // Create backup
    createBackup() {
        const db = this.getDB();
        if (db) {
            const backup = {
                id: `BACKUP${Date.now()}`,
                data: JSON.parse(JSON.stringify(db)), // Deep clone
                createdAt: new Date().toISOString(),
                size: JSON.stringify(db).length
            };

            if (!db.backups) {
                db.backups = [];
            }

            db.backups.push(backup);
            this.setDB(db);
            return backup;
        }
        return null;
    }

    // Restore from backup
    restoreBackup(backupId) {
        const db = this.getDB();
        if (db && db.backups) {
            const backup = db.backups.find(b => b.id === backupId);
            if (backup) {
                localStorage.setItem(this.dbName, JSON.stringify(backup.data));
                return true;
            }
        }
        return false;
    }

    // Export database
    exportDB() {
        const db = this.getDB();
        return db ? JSON.stringify(db, null, 2) : null;
    }

    // Import database
    importDB(jsonData) {
        try {
            const data = JSON.parse(jsonData);
            if (data && data.students !== undefined) {
                return this.setDB(data);
            }
            return false;
        } catch (error) {
            console.error('Error importing database:', error);
            return false;
        }
    }

    // ACADEMIC RECORDS MANAGEMENT

    // Add/Update student marks for a semester
    updateStudentMarks(studentId, semester, subjects) {
        const db = this.getDB();
        if (db) {
            const student = db.students.find(s => s.id === studentId);
            if (student) {
                // Initialize academic records if not exists
                if (!student.academicRecords) {
                    student.academicRecords = {
                        currentYear: new Date().getFullYear(),
                        semesters: {
                            'Semester 1': { subjects: {}, totalMarks: 0, obtainedMarks: 0, percentage: 0, grade: '', status: 'pending' },
                            'Semester 2': { subjects: {}, totalMarks: 0, obtainedMarks: 0, percentage: 0, grade: '', status: 'pending' },
                            'Semester 3': { subjects: {}, totalMarks: 0, obtainedMarks: 0, percentage: 0, grade: '', status: 'pending' }
                        },
                        overallPerformance: { totalMarks: 0, obtainedMarks: 0, percentage: 0, grade: '', rank: 0 }
                    };
                }

                // Update semester marks
                const semesterData = student.academicRecords.semesters[semester];
                semesterData.subjects = subjects;
                
                // Calculate totals
                let totalMarks = 0;
                let obtainedMarks = 0;
                
                Object.values(subjects).forEach(subject => {
                    totalMarks += parseFloat(subject.totalMarks) || 0;
                    obtainedMarks += parseFloat(subject.obtainedMarks) || 0;
                });
                
                semesterData.totalMarks = totalMarks;
                semesterData.obtainedMarks = obtainedMarks;
                semesterData.percentage = totalMarks > 0 ? (obtainedMarks / totalMarks) * 100 : 0;
                semesterData.grade = this.calculateGrade(semesterData.percentage);
                semesterData.status = 'completed';
                semesterData.updatedAt = new Date().toISOString();

                // Update overall performance
                this.calculateOverallPerformance(student);
                
                student.updatedAt = new Date().toISOString();
                return this.setDB(db);
            }
        }
        return false;
    }

    // Calculate overall performance
    calculateOverallPerformance(student) {
        const semesters = student.academicRecords.semesters;
        let totalMarks = 0;
        let obtainedMarks = 0;
        let completedSemesters = 0;

        Object.values(semesters).forEach(semester => {
            if (semester.status === 'completed') {
                totalMarks += semester.totalMarks;
                obtainedMarks += semester.obtainedMarks;
                completedSemesters++;
            }
        });

        const overall = student.academicRecords.overallPerformance;
        overall.totalMarks = totalMarks;
        overall.obtainedMarks = obtainedMarks;
        overall.percentage = totalMarks > 0 ? (obtainedMarks / totalMarks) * 100 : 0;
        overall.grade = this.calculateGrade(overall.percentage);
        overall.completedSemesters = completedSemesters;
    }

    // Calculate grade based on percentage
    calculateGrade(percentage) {
        if (percentage >= 90) return 'A+';
        if (percentage >= 80) return 'A';
        if (percentage >= 70) return 'B+';
        if (percentage >= 60) return 'B';
        if (percentage >= 50) return 'C+';
        if (percentage >= 40) return 'C';
        if (percentage >= 33) return 'D';
        return 'F';
    }

    // Get student academic records
    getStudentAcademicRecords(studentId) {
        const student = this.getStudentById(studentId);
        return student?.academicRecords || null;
    }

    // Get class academic summary
    getClassAcademicSummary(className) {
        const students = this.getStudents().filter(s => s.class === className);
        const summary = {
            totalStudents: students.length,
            completedResults: 0,
            averagePercentage: 0,
            topPerformers: [],
            gradeDistribution: { 'A+': 0, 'A': 0, 'B+': 0, 'B': 0, 'C+': 0, 'C': 0, 'D': 0, 'F': 0 }
        };

        let totalPercentage = 0;
        const performanceData = [];

        students.forEach(student => {
            if (student.academicRecords?.overallPerformance?.completedSemesters > 0) {
                summary.completedResults++;
                const percentage = student.academicRecords.overallPerformance.percentage;
                const grade = student.academicRecords.overallPerformance.grade;
                
                totalPercentage += percentage;
                summary.gradeDistribution[grade]++;
                
                performanceData.push({
                    id: student.id,
                    name: student.name,
                    percentage: percentage,
                    grade: grade
                });
            }
        });

        summary.averagePercentage = summary.completedResults > 0 ? totalPercentage / summary.completedResults : 0;
        summary.topPerformers = performanceData.sort((a, b) => b.percentage - a.percentage).slice(0, 5);

        return summary;
    }

    // Get dashboard statistics
    getDashboardStats() {
        const db = this.getDB();
        if (db) {
            const students = db.students || [];
            const finances = db.finances || {};
            const currentMonth = new Date().getMonth();
            const currentYear = new Date().getFullYear();

            // Monthly income
            const monthlyIncome = (finances.income || [])
                .filter(inc => {
                    try {
                        const date = new Date(inc.createdAt);
                        return date.getMonth() === currentMonth && date.getFullYear() === currentYear;
                    } catch {
                        return false;
                    }
                })
                .reduce((sum, inc) => sum + parseFloat(inc.amount || 0), 0);

            // Students by class
            const studentsByClass = students.reduce((acc, student) => {
                const className = student.class || 'Unknown';
                acc[className] = (acc[className] || 0) + 1;
                return acc;
            }, {});

            // Fee statistics
            const totalMonthlyFees = students.reduce((sum, student) => sum + parseFloat(student.monthlyFee || 0), 0);
            const totalFeesSubmitted = students.reduce((sum, student) => sum + parseFloat(student.totalFeesSubmitted || 0), 0);
            const totalPendingFees = totalMonthlyFees - totalFeesSubmitted;

            return {
                totalStudents: students.length,
                totalRevenue: finances.totalIncome || 0,
                pendingFees: totalPendingFees,
                monthIncome: monthlyIncome,
                studentsByClass,
                totalMonthlyFees,
                totalFeesSubmitted
            };
        }
        return {
            totalStudents: 0,
            totalRevenue: 0,
            pendingFees: 0,
            monthIncome: 0,
            studentsByClass: {},
            totalMonthlyFees: 0,
            totalFeesSubmitted: 0
        };
    }

    // DATA VALIDATION

    // Validate student data
    validateStudentData(data) {
        const errors = [];

        if (!data.name || data.name.trim().length < 2) {
            errors.push('Name is required and must be at least 2 characters long');
        }

        if (!data.fatherName || data.fatherName.trim().length < 2) {
            errors.push('Father name is required');
        }

        if (!data.class || data.class.trim().length === 0) {
            errors.push('Class is required');
        }

        if (!data.monthlyFee || isNaN(data.monthlyFee) || parseFloat(data.monthlyFee) <= 0) {
            errors.push('Valid monthly fee is required');
        }

        return {
            isValid: errors.length === 0,
            errors
        };
    }

    // Cleanup old backups (keep only last 10)
    cleanupBackups() {
        const db = this.getDB();
        if (db && db.backups && db.backups.length > 10) {
            db.backups = db.backups.slice(-10);
            this.setDB(db);
        }
    }

    // TESTING METHOD - Remove in production
    testDatabase() {
        console.log('🧪 Testing Database...');
        const db = this.getDB();
        console.log('Database exists:', db ? 'YES' : 'NO');
        console.log('Total students:', db?.students?.length || 0);
        console.log('Total users:', db?.users?.length || 0);
        console.log('Database structure:', db);
        return db;
    }
}

// Create global database instance
const AIMSDB = new AIMSDatabase();

// Test database on load
console.log('🚀 AIMS Database initialized');
AIMSDB.testDatabase();