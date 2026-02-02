// AIMS - Student Results Management System
class ResultsManager {
    constructor() {
        this.whatsappGroupLink = 'https://chat.whatsapp.com/BFrfoi0aLdTJVWDOV4XPMs';
        this.init();
    }

    init() {
        if (this.isOnResultsPage()) {
            this.setupEventListeners();
            this.loadFilters();
            this.loadResults();
        }
    }

    isOnResultsPage() {
        return window.location.pathname.includes('student-results.html');
    }

    setupEventListeners() {
        // Add Result button
        const addResultBtn = document.getElementById('addResultBtn');
        if (addResultBtn) {
            addResultBtn.addEventListener('click', () => this.showAddResultModal());
        }

        // Save Result button
        const saveResultBtn = document.getElementById('saveResultBtn');
        if (saveResultBtn) {
            saveResultBtn.addEventListener('click', () => this.saveResult());
        }

        // Share WhatsApp button
        const shareWhatsAppBtn = document.getElementById('shareWhatsAppBtn');
        if (shareWhatsAppBtn) {
            shareWhatsAppBtn.addEventListener('click', () => this.shareOnWhatsApp());
        }

        // Print Result button
        const printResultBtn = document.getElementById('printResultBtn');
        if (printResultBtn) {
            printResultBtn.addEventListener('click', () => this.printResult());
        }

        // Filters
        const classFilter = document.getElementById('classFilter');
        const semesterFilter = document.getElementById('semesterFilter');
        const studentSearch = document.getElementById('studentSearch');

        if (classFilter) classFilter.addEventListener('change', () => this.loadResults());
        if (semesterFilter) semesterFilter.addEventListener('change', () => this.loadResults());
        if (studentSearch) {
            studentSearch.addEventListener('input', AIMSUtils.debounce(() => this.loadResults(), 300));
        }
    }

    loadFilters() {
        // Load class options
        const classFilter = document.getElementById('classFilter');
        if (classFilter) {
            const classes = AIMSUtils.generateClassOptions();
            classFilter.innerHTML = '<option value="">All Classes</option>' + 
                classes.map(cls => `<option value="${cls}">${cls}</option>`).join('');
        }

        // Load student options for modal
        const studentSelect = document.getElementById('studentSelect');
        if (studentSelect) {
            const students = AIMSDB.getStudents();
            studentSelect.innerHTML = '<option value="">Choose Student</option>' + 
                students.map(student => `<option value="${student.id}">${student.name} (${student.id}) - ${student.class}</option>`).join('');
        }
    }

    loadResults() {
        const classFilter = document.getElementById('classFilter')?.value || '';
        const semesterFilter = document.getElementById('semesterFilter')?.value || '';
        const searchQuery = document.getElementById('studentSearch')?.value || '';

        let students = AIMSDB.getStudents();

        // Apply filters
        if (classFilter) {
            students = students.filter(student => student.class === classFilter);
        }

        if (searchQuery) {
            const query = searchQuery.toLowerCase();
            students = students.filter(student => 
                student.name.toLowerCase().includes(query) || 
                student.id.toLowerCase().includes(query)
            );
        }

        this.renderResults(students, semesterFilter);
    }

    renderResults(students, semesterFilter) {
        const tbody = document.getElementById('resultsTableBody');
        const emptyState = document.getElementById('resultsEmptyState');

        if (!tbody) return;

        if (students.length === 0) {
            tbody.innerHTML = '';
            if (emptyState) emptyState.style.display = 'block';
            return;
        }

        if (emptyState) emptyState.style.display = 'none';

        tbody.innerHTML = students.map(student => {
            const academicRecords = student.academicRecords || {};
            const overallPerformance = academicRecords.overallPerformance || {};
            const semesters = academicRecords.semesters || {};

            return `
                <tr>
                    <td>
                        <div class="d-flex align-items-center">
                            ${student.photo ? 
                                `<img src="${student.photo}" alt="${student.name}" class="student-photo-sm me-2">` : 
                                `<div class="student-avatar-sm me-2">${student.name.charAt(0)}</div>`
                            }
                            <div>
                                <div class="fw-bold">${student.name}</div>
                                <small class="text-muted">${student.id}</small>
                            </div>
                        </div>
                    </td>
                    <td>${student.class}</td>
                    <td>
                        <span class="fw-bold ${this.getPercentageClass(overallPerformance.percentage || 0)}">
                            ${(overallPerformance.percentage || 0).toFixed(1)}%
                        </span>
                    </td>
                    <td>
                        <span class="badge ${this.getGradeBadgeClass(overallPerformance.grade || 'N/A')}">
                            ${overallPerformance.grade || 'N/A'}
                        </span>
                    </td>
                    <td>${this.renderSemesterStatus(semesters['Semester 1'])}</td>
                    <td>${this.renderSemesterStatus(semesters['Semester 2'])}</td>
                    <td>${this.renderSemesterStatus(semesters['Semester 3'])}</td>
                    <td>
                        <div class="btn-group btn-group-sm">
                            <button class="btn btn-outline-primary" onclick="resultsManager.viewResult('${student.id}')" title="View">
                                <i class="fas fa-eye"></i>
                            </button>
                            <button class="btn btn-outline-secondary" onclick="resultsManager.editResult('${student.id}')" title="Edit">
                                <i class="fas fa-edit"></i>
                            </button>
                            <button class="btn btn-outline-success" onclick="resultsManager.shareResult('${student.id}')" title="Share">
                                <i class="fab fa-whatsapp"></i>
                            </button>
                        </div>
                    </td>
                </tr>
            `;
        }).join('');
    }

    renderSemesterStatus(semester) {
        if (!semester || semester.status === 'pending') {
            return '<span class="badge bg-secondary">Pending</span>';
        }
        
        return `
            <div>
                <span class="badge ${this.getGradeBadgeClass(semester.grade)}">${semester.grade}</span>
                <small class="d-block text-muted">${semester.percentage.toFixed(1)}%</small>
            </div>
        `;
    }

    getPercentageClass(percentage) {
        if (percentage >= 80) return 'text-success';
        if (percentage >= 60) return 'text-warning';
        if (percentage >= 40) return 'text-danger';
        return 'text-muted';
    }

    getGradeBadgeClass(grade) {
        const gradeClasses = {
            'A+': 'bg-success',
            'A': 'bg-success',
            'B+': 'bg-primary',
            'B': 'bg-primary',
            'C+': 'bg-warning',
            'C': 'bg-warning',
            'D': 'bg-danger',
            'F': 'bg-danger',
            'N/A': 'bg-secondary'
        };
        return gradeClasses[grade] || 'bg-secondary';
    }

    showAddResultModal() {
        const modal = new bootstrap.Modal(document.getElementById('resultModal'));
        document.getElementById('resultModalTitle').textContent = 'Add Student Result';
        document.getElementById('resultForm').reset();
        document.getElementById('editStudentId').value = '';
        document.getElementById('subjectsList').innerHTML = '';
        this.addSubjectToModal(); // Add one subject by default
        modal.show();
    }

    addSubjectToModal() {
        const container = document.getElementById('subjectsList');
        const subjectId = Date.now();
        
        const subjectHtml = `
            <div class="row mb-2 subject-row" data-subject-id="${subjectId}">
                <div class="col-md-4">
                    <input type="text" class="form-control form-control-sm" placeholder="Subject Name" name="subject_name_${subjectId}">
                </div>
                <div class="col-md-3">
                    <input type="number" class="form-control form-control-sm" placeholder="Total Marks" name="total_marks_${subjectId}" min="0">
                </div>
                <div class="col-md-3">
                    <input type="number" class="form-control form-control-sm" placeholder="Obtained Marks" name="obtained_marks_${subjectId}" min="0">
                </div>
                <div class="col-md-2">
                    <button type="button" class="btn btn-sm btn-outline-danger" onclick="this.closest('.subject-row').remove()">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
            </div>
        `;
        
        container.insertAdjacentHTML('beforeend', subjectHtml);
    }

    saveResult() {
        const studentId = document.getElementById('studentSelect').value || document.getElementById('editStudentId').value;
        const semester = document.getElementById('semesterSelect').value;

        if (!studentId || !semester) {
            AIMSUtils.showNotification('Please select student and semester', 'error');
            return;
        }

        // Collect subjects data
        const subjects = {};
        const subjectRows = document.querySelectorAll('#subjectsList .subject-row');
        
        subjectRows.forEach(row => {
            const subjectId = row.dataset.subjectId;
            const subjectName = row.querySelector(`input[name="subject_name_${subjectId}"]`).value;
            const totalMarks = row.querySelector(`input[name="total_marks_${subjectId}"]`).value;
            const obtainedMarks = row.querySelector(`input[name="obtained_marks_${subjectId}"]`).value;

            if (subjectName && totalMarks && obtainedMarks) {
                subjects[subjectName] = {
                    totalMarks: parseFloat(totalMarks),
                    obtainedMarks: parseFloat(obtainedMarks)
                };
            }
        });

        if (Object.keys(subjects).length === 0) {
            AIMSUtils.showNotification('Please add at least one subject with marks', 'error');
            return;
        }

        // Save to database
        const success = AIMSDB.updateStudentMarks(studentId, semester, subjects);
        
        if (success) {
            AIMSUtils.showNotification('Student result saved successfully!', 'success');
            const modal = bootstrap.Modal.getInstance(document.getElementById('resultModal'));
            modal.hide();
            this.loadResults();
        } else {
            AIMSUtils.showNotification('Error saving result', 'error');
        }
    }

    viewResult(studentId) {
        const student = AIMSDB.getStudentById(studentId);
        if (!student) return;

        const academicRecords = student.academicRecords || {};
        const semesters = academicRecords.semesters || {};
        const overallPerformance = academicRecords.overallPerformance || {};

        const resultHtml = `
            <div class="result-card">
                <div class="text-center mb-4">
                    <h3>Academic Result</h3>
                    <h4>${student.name} (${student.id})</h4>
                    <p class="text-muted">Class: ${student.class} | Academic Year: ${academicRecords.currentYear || new Date().getFullYear()}</p>
                </div>

                <div class="row mb-4">
                    <div class="col-md-4 text-center">
                        <h5>Overall Performance</h5>
                        <div class="display-4 ${this.getPercentageClass(overallPerformance.percentage || 0)}">
                            ${(overallPerformance.percentage || 0).toFixed(1)}%
                        </div>
                        <span class="badge ${this.getGradeBadgeClass(overallPerformance.grade || 'N/A')} fs-6">
                            Grade: ${overallPerformance.grade || 'N/A'}
                        </span>
                    </div>
                    <div class="col-md-8">
                        <div class="row text-center">
                            <div class="col-4">
                                <h6>Total Marks</h6>
                                <div class="fs-4">${overallPerformance.totalMarks || 0}</div>
                            </div>
                            <div class="col-4">
                                <h6>Obtained Marks</h6>
                                <div class="fs-4">${overallPerformance.obtainedMarks || 0}</div>
                            </div>
                            <div class="col-4">
                                <h6>Completed Semesters</h6>
                                <div class="fs-4">${overallPerformance.completedSemesters || 0}/3</div>
                            </div>
                        </div>
                    </div>
                </div>

                ${Object.entries(semesters).map(([semesterName, semesterData]) => {
                    if (semesterData.status === 'pending' || !semesterData.subjects || Object.keys(semesterData.subjects).length === 0) {
                        return `
                            <div class="card mb-3">
                                <div class="card-header">
                                    <h6>${semesterName} - <span class="badge bg-secondary">Pending</span></h6>
                                </div>
                                <div class="card-body text-center text-muted">
                                    No results available
                                </div>
                            </div>
                        `;
                    }

                    return `
                        <div class="card mb-3">
                            <div class="card-header">
                                <div class="d-flex justify-content-between align-items-center">
                                    <h6>${semesterName}</h6>
                                    <div>
                                        <span class="badge ${this.getGradeBadgeClass(semesterData.grade)}">${semesterData.grade}</span>
                                        <span class="ms-2">${semesterData.percentage.toFixed(1)}%</span>
                                    </div>
                                </div>
                            </div>
                            <div class="card-body">
                                <div class="table-responsive">
                                    <table class="table table-sm">
                                        <thead>
                                            <tr>
                                                <th>Subject</th>
                                                <th>Total Marks</th>
                                                <th>Obtained Marks</th>
                                                <th>Percentage</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            ${Object.entries(semesterData.subjects).map(([subjectName, subjectData]) => `
                                                <tr>
                                                    <td>${subjectName}</td>
                                                    <td>${subjectData.totalMarks}</td>
                                                    <td>${subjectData.obtainedMarks}</td>
                                                    <td class="${this.getPercentageClass((subjectData.obtainedMarks / subjectData.totalMarks) * 100)}">
                                                        ${((subjectData.obtainedMarks / subjectData.totalMarks) * 100).toFixed(1)}%
                                                    </td>
                                                </tr>
                                            `).join('')}
                                        </tbody>
                                    </table>
                                </div>
                                <div class="row mt-3">
                                    <div class="col-4">
                                        <strong>Total: ${semesterData.totalMarks}</strong>
                                    </div>
                                    <div class="col-4">
                                        <strong>Obtained: ${semesterData.obtainedMarks}</strong>
                                    </div>
                                    <div class="col-4">
                                        <strong>Percentage: ${semesterData.percentage.toFixed(1)}%</strong>
                                    </div>
                                </div>
                            </div>
                        </div>
                    `;
                }).join('')}
            </div>
        `;

        document.getElementById('viewResultContent').innerHTML = resultHtml;
        
        // Store current student ID for sharing
        this.currentViewingStudentId = studentId;
        
        const modal = new bootstrap.Modal(document.getElementById('viewResultModal'));
        modal.show();
    }

    editResult(studentId) {
        const student = AIMSDB.getStudentById(studentId);
        if (!student) return;

        // Show modal with student pre-selected
        const modal = new bootstrap.Modal(document.getElementById('resultModal'));
        document.getElementById('resultModalTitle').textContent = 'Edit Student Result';
        document.getElementById('editStudentId').value = studentId;
        document.getElementById('studentSelect').value = studentId;
        document.getElementById('studentSelect').disabled = true;
        
        modal.show();
    }

    shareResult(studentId) {
        this.viewResult(studentId);
        // The share button will be available in the view modal
    }

    shareOnWhatsApp() {
        if (!this.currentViewingStudentId) return;

        const student = AIMSDB.getStudentById(this.currentViewingStudentId);
        if (!student) return;

        const academicRecords = student.academicRecords || {};
        const overallPerformance = academicRecords.overallPerformance || {};
        const semesters = academicRecords.semesters || {};

        // Create WhatsApp message
        let message = `🎓 *AIMS - Student Result*\n\n`;
        message += `👨‍🎓 *Student:* ${student.name}\n`;
        message += `🆔 *ID:* ${student.id}\n`;
        message += `📚 *Class:* ${student.class}\n`;
        message += `📅 *Academic Year:* ${academicRecords.currentYear || new Date().getFullYear()}\n\n`;
        
        message += `📊 *Overall Performance:*\n`;
        message += `• Percentage: ${(overallPerformance.percentage || 0).toFixed(1)}%\n`;
        message += `• Grade: ${overallPerformance.grade || 'N/A'}\n`;
        message += `• Total Marks: ${overallPerformance.obtainedMarks || 0}/${overallPerformance.totalMarks || 0}\n\n`;

        // Add semester details
        Object.entries(semesters).forEach(([semesterName, semesterData]) => {
            if (semesterData.status === 'completed' && semesterData.subjects) {
                message += `📋 *${semesterName}:*\n`;
                message += `• Grade: ${semesterData.grade} (${semesterData.percentage.toFixed(1)}%)\n`;
                message += `• Marks: ${semesterData.obtainedMarks}/${semesterData.totalMarks}\n`;
                
                Object.entries(semesterData.subjects).forEach(([subjectName, subjectData]) => {
                    const subjectPercentage = ((subjectData.obtainedMarks / subjectData.totalMarks) * 100).toFixed(1);
                    message += `  - ${subjectName}: ${subjectData.obtainedMarks}/${subjectData.totalMarks} (${subjectPercentage}%)\n`;
                });
                message += `\n`;
            }
        });

        message += `\n📱 Generated by AIMS - Student Management System`;

        // Create WhatsApp URL
        const whatsappUrl = `${this.whatsappGroupLink}?text=${encodeURIComponent(message)}`;
        
        // Open WhatsApp
        window.open(whatsappUrl, '_blank');
        
        AIMSUtils.showNotification('Opening WhatsApp to share result...', 'success');
    }

    printResult() {
        if (!this.currentViewingStudentId) return;

        const printContent = document.getElementById('viewResultContent').innerHTML;
        const printWindow = window.open('', '_blank');
        
        printWindow.document.write(`
            <!DOCTYPE html>
            <html>
            <head>
                <title>Student Result - AIMS</title>
                <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css" rel="stylesheet">
                <style>
                    body { font-family: Arial, sans-serif; }
                    .result-card { max-width: 800px; margin: 0 auto; padding: 20px; }
                    @media print {
                        .btn { display: none !important; }
                        body { print-color-adjust: exact; }
                    }
                </style>
            </head>
            <body>
                <div class="container">
                    ${printContent}
                </div>
                <script>
                    window.onload = function() {
                        window.print();
                        window.onafterprint = function() {
                            window.close();
                        };
                    };
                </script>
            </body>
            </html>
        `);
        
        printWindow.document.close();
    }
}

// Global functions
window.addSubjectToModal = function() {
    if (window.resultsManager) {
        window.resultsManager.addSubjectToModal();
    }
};

window.loadResults = function() {
    if (window.resultsManager) {
        window.resultsManager.loadResults();
    }
};

// Initialize results manager
document.addEventListener('DOMContentLoaded', function() {
    window.resultsManager = new ResultsManager();
});