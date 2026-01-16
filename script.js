let studyData = [];
let filteredSections = [];

// Load and initialize the study guide
async function loadStudyGuide() {
    try {
        console.log('Attempting to fetch qs.json...');
        // Try fetching the JSON file
        const response = await fetch('./qs.json');
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        console.log('Data loaded successfully:', data);
        
        if (!data.sections || data.sections.length === 0) {
            throw new Error('No sections found in data');
        }
        
        studyData = data.sections;
        console.log('Study data set:', studyData.length, 'sections');
        renderStudyGuide(studyData);
    } catch (error) {
        console.error('Error loading study guide:', error);
        // Try an alternative fetch with absolute path
        try {
            console.log('Trying alternative fetch path...');
            const response = await fetch('/qs.json');
            const data = await response.json();
            
            if (data.sections && data.sections.length > 0) {
                studyData = data.sections;
                renderStudyGuide(studyData);
                return;
            }
        } catch (altError) {
            console.error('Alternative fetch also failed:', altError);
        }
        
        const errorMsg = `<div class="no-results"><div class="no-results-icon">⚠️</div><p>Error loading study guide: ${error.message}</p><p style="font-size: 0.9em; margin-top: 10px;">Check browser console for details. Make sure qs.json is in the same directory.</p></div>`;
        document.getElementById('content').innerHTML = errorMsg;
    }
}

// Render the study guide
function renderStudyGuide(sections) {
    const content = document.getElementById('content');
    
    console.log('Rendering', sections.length, 'sections');
    
    if (!sections || sections.length === 0) {
        console.warn('No sections to render');
        content.innerHTML = '<div class="no-results"><div class="no-results-icon">🔍</div><p>No questions found matching your search.</p></div>';
        return;
    }

    const html = sections.map((section, sectionIndex) => 
        createSectionHTML(section, sectionIndex)
    ).join('');
    
    console.log('Generated HTML length:', html.length);
    content.innerHTML = html;

    // Add event listeners
    attachEventListeners();
    console.log('Event listeners attached');
}

// Create section HTML
function createSectionHTML(section, sectionIndex) {
    const questionBlocks = section.questions.map((question, qIndex) => 
        createQuestionBlockHTML(question, sectionIndex, qIndex)
    ).join('');

    return `
        <div class="section">
            <div class="section-header" onclick="toggleSection(this)">
                <h2>${section.chapter}</h2>
                <span class="section-toggle">▼</span>
            </div>
            <div class="section-content">
                ${questionBlocks}
            </div>
        </div>
    `;
}

// Create question block HTML
function createQuestionBlockHTML(question, sectionIndex, qIndex) {
    let content = '';

    if (question.instruction) {
        content += `<div class="instruction">${question.instruction}</div>`;
    }

    if (question.type === 'identification' || question.type === 'conversion' || question.type === 'table_completion' || question.type === 'bond_type' || question.type === 'classification' || question.type === 'valence_electrons' || question.type === 'notation') {
        content += '<div class="items-list">';
        question.items.forEach((item, itemIndex) => {
            const itemKey = item.value || item.prop || item.pair || item.element || item.target || Object.keys(item)[0];
            const answer = item.answer;
            content += createItemHTML(itemKey, answer, sectionIndex, qIndex, itemIndex);
        });
        content += '</div>';
    } else if (question.type === 'periodic_trends') {
        // periodic_trends has items with 'q' and 'answer' fields
        content += '<div class="items-list">';
        question.items.forEach((item, itemIndex) => {
            const itemKey = item.q;
            const answer = item.answer;
            content += createItemHTML(itemKey, answer, sectionIndex, qIndex, itemIndex);
        });
        content += '</div>';
    } else if (question.type === 'computation') {
        content += '<div class="items-list">';
        question.items.forEach((item, itemIndex) => {
            const problem = item.problem;
            const answer = item.answer;
            content += createItemHTML(problem, answer, sectionIndex, qIndex, itemIndex);
        });
        content += '</div>';
    } else if (question.type === 'calculation' || question.type === 'word_problem' || question.type === 'ion_formation') {
        content += '<div class="word-problems">';
        question.questions.forEach((q, itemIndex) => {
            const questionText = q.q || q.question || '';
            const answer = q.answer;
            content += createWordProblemHTML(questionText, answer, sectionIndex, qIndex, itemIndex);
        });
        content += '</div>';
    } else if (question.type === 'molecular_geometry') {
        content += '<div class="items-list">';
        question.items.forEach((item, itemIndex) => {
            const molecule = item.molecule;
            const answer = item.answer;
            content += createItemHTML(molecule, answer, sectionIndex, qIndex, itemIndex);
        });
        content += '</div>';
    }

    return `
        <div class="question-block">
            ${question.type ? `<div class="question-type">${question.type.replace(/_/g, ' ')}</div>` : ''}
            ${content}
        </div>
    `;
}

// Create item HTML
function createItemHTML(problem, answer, sectionIndex, qIndex, itemIndex) {
    return `
        <div class="item" data-section="${sectionIndex}" data-question="${qIndex}" data-item="${itemIndex}">
            <div class="item-problem">${problem}</div>
            <div class="item-answer">✓ ${answer}</div>
        </div>
    `;
}

// Create word problem HTML
function createWordProblemHTML(questionText, answer, sectionIndex, qIndex, itemIndex) {
    return `
        <div class="word-problem" data-section="${sectionIndex}" data-question="${qIndex}" data-item="${itemIndex}">
            <div class="word-problem-q">${questionText}</div>
            <div class="word-problem-answer">✓ ${answer}</div>
        </div>
    `;
}

// Toggle section collapse/expand
function toggleSection(header) {
    const section = header.closest('.section');
    section.classList.toggle('collapsed');
}

// Toggle answer visibility
function toggleAnswer(element) {
    element.classList.toggle('show-answer');
}

// Setup control event listeners
function setupControlListeners() {
    // Reveal all answers
    const revealBtn = document.getElementById('revealAllBtn');
    if (revealBtn) {
        revealBtn.addEventListener('click', () => {
            document.querySelectorAll('.item, .word-problem').forEach(el => {
                el.classList.add('show-answer');
            });
        });
    }

    // Hide all answers
    const hideBtn = document.getElementById('hideAllBtn');
    if (hideBtn) {
        hideBtn.addEventListener('click', () => {
            document.querySelectorAll('.item, .word-problem').forEach(el => {
                el.classList.remove('show-answer');
            });
        });
    }

    // Search functionality
    const searchInput = document.getElementById('searchInput');
    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            const searchTerm = e.target.value.toLowerCase();
            
            if (searchTerm === '') {
                renderStudyGuide(studyData);
                return;
            }

            // Filter sections based on search term
            const filtered = studyData.map(section => {
                const filteredQuestions = section.questions.map(question => {
                    let questionCopy = JSON.parse(JSON.stringify(question));
                    
                    if (question.items) {
                        questionCopy.items = question.items.filter(item => {
                            const itemKey = item.value || item.prop || item.pair || item.element || item.target || Object.keys(item)[0];
                            const answer = item.answer;
                            return itemKey.toLowerCase().includes(searchTerm) || answer.toLowerCase().includes(searchTerm);
                        });
                        if (questionCopy.items.length === 0) return null;
                    } else if (question.questions) {
                        questionCopy.questions = question.questions.filter(q => {
                            const text = q.q || q.question || '';
                            const answer = q.answer;
                            return text.toLowerCase().includes(searchTerm) || answer.toLowerCase().includes(searchTerm);
                        });
                        if (questionCopy.questions.length === 0) return null;
                    }
                    
                    return questionCopy;
                }).filter(q => q !== null);

                if (filteredQuestions.length === 0) return null;
                
                return {
                    ...section,
                    questions: filteredQuestions
                };
            }).filter(section => section !== null);

            renderStudyGuide(filtered);
        });
    }
}

// Attach event listeners to items
function attachEventListeners() {
    const content = document.getElementById('content');
    content.addEventListener('click', (e) => {
        const item = e.target.closest('.item, .word-problem');
        if (item) {
            e.stopPropagation();
            toggleAnswer(item);
        }
    });
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
    console.log('DOMContentLoaded event fired');
    setupControlListeners();
    loadStudyGuide();
});

console.log('Script loaded');
