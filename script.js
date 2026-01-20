let quizData = [];
let currentQuestions = [];
let currentQuestionIndex = 0;
let userAnswers = [];
let currentSection = null;

// Load quiz data
async function loadQuizData() {
    try {
        const response = await fetch('./qs.json?v=2');
        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
        
        const data = await response.json();
        if (!data.sections || data.sections.length === 0) {
            throw new Error('No sections found in data');
        }
        
        quizData = data.sections;
        renderStartScreen();
    } catch (error) {
        console.error('Error loading quiz data:', error);
        document.getElementById('startScreen').innerHTML = 
            `<div class="no-results"><div class="no-results-icon">⚠️</div><p>Error loading quiz data: ${error.message}</p></div>`;
    }
}

// Render start screen with section selection
function renderStartScreen() {
    const startScreen = document.getElementById('startScreen');
    const filterInput = document.getElementById('sectionFilterInput');
    const selectorDiv = document.getElementById('sectionSelector');
    
    const displaySections = quizData.filter(section => 
        section.chapter.toLowerCase().includes((filterInput?.value || '').toLowerCase())
    );
    
    selectorDiv.innerHTML = displaySections.map((section, index) => {
        const questionCount = countAllQuestions(section);
        return `
            <div class="section-button">
                <h3>${section.chapter}</h3>
                <p>${questionCount} question${questionCount !== 1 ? 's' : ''}</p>
                <button class="btn btn-primary" onclick="startQuiz(${index})">Start Quiz</button>
            </div>
        `;
    }).join('');
    
    if (filterInput) {
        filterInput.addEventListener('input', () => renderStartScreen());
    }
    
    startScreen.style.display = 'block';
    document.getElementById('quizMode').style.display = 'none';
    document.getElementById('resultsScreen').style.display = 'none';
}

// Count all questions in a section
function countAllQuestions(section) {
    return section.questions.reduce((count, q) => {
        if (q.items) return count + q.items.length;
        if (q.questions) return count + q.questions.length;
        return count + 1;
    }, 0);
}

// Start quiz for a section
function startQuiz(sectionIndex) {
    currentSection = quizData[sectionIndex];
    currentQuestions = [];
    
    // Flatten all questions from the section
    currentSection.questions.forEach(questionBlock => {
        if (questionBlock.items) {
            questionBlock.items.forEach((item, itemIndex) => {
                currentQuestions.push({
                    ...questionBlock,
                    item: item,
                    itemIndex: itemIndex,
                    isItem: true
                });
            });
        } else if (questionBlock.questions) {
            questionBlock.questions.forEach((q, qIndex) => {
                currentQuestions.push({
                    ...questionBlock,
                    question: q,
                    questionIndex: qIndex,
                    isItem: false
                });
            });
        }
    });
    
    currentQuestionIndex = 0;
    userAnswers = new Array(currentQuestions.length).fill(null);
    
    document.getElementById('startScreen').style.display = 'none';
    document.getElementById('quizMode').style.display = 'block';
    document.getElementById('resultsScreen').style.display = 'none';
    
    renderQuestion();
}

// Render current question
function renderQuestion() {
    const questionData = currentQuestions[currentQuestionIndex];
    const quizContent = document.getElementById('quizContent');
    
    // Update progress
    document.getElementById('questionCounter').textContent = 
        `Question ${currentQuestionIndex + 1} of ${currentQuestions.length}`;
    updateProgressBar();
    
    let html = '';
    
    // Question type badge
    html += `<div class="question-type-badge">${questionData.type.replace(/_/g, ' ')}</div>`;
    
    // Question text / instruction
    if (questionData.isItem) {
        if (questionData.instruction) {
            html += `<div class="instruction">${questionData.instruction}</div>`;
        }
        
        const itemKey = getItemKey(questionData.item, questionData.type);
        html += `<div class="question-text">${itemKey}</div>`;
        
        // Generate answer options based on type
        html += generateAnswerOptions(questionData);
    } else {
        const q = questionData.question;
        html += `<div class="question-text">${q.q || q.question || ''}</div>`;
        html += generateAnswerOptions(questionData);
    }
    
    // Feedback area
    html += `<div class="feedback" id="feedback"></div>`;
    
    quizContent.innerHTML = html;
    
    // Add event listeners
    setupQuestionListeners(questionData);
    
    // Update button states
    updateNavButtons();
}

// Get item key based on type
function getItemKey(item, type) {
    if (item.value) return item.value;
    if (item.problem) return item.problem;
    if (item.prop) return item.prop;
    if (item.pair) return item.pair;
    if (item.element) return item.element;
    if (item.target) return item.target;
    if (item.molecule) return item.molecule;
    if (item.q) return item.q;
    return JSON.stringify(item);
}

// Generate answer options for a question
function generateAnswerOptions(questionData) {
    const answer = questionData.isItem ? questionData.item.answer : questionData.question.answer;
    let options = [];
    
    // Use predefined options if available
    if (questionData.isItem) {
        if (questionData.item && questionData.item.options && Array.isArray(questionData.item.options)) {
            options = [...questionData.item.options];
        } else {
            console.warn('No options found for item:', questionData.item);
            options = [answer];
        }
    } else {
        if (questionData.question && questionData.question.options && Array.isArray(questionData.question.options)) {
            options = [...questionData.question.options];
        } else {
            console.warn('No options found for question:', questionData.question);
            options = [answer];
        }
    }
    
    // Shuffle options
    options = shuffleArray(options);
    
    const isCorrect = userAnswers[currentQuestionIndex];
    
    let html = options.map((option, idx) => {
        const isSelected = isCorrect === option;
        let optionClass = 'option';
        
        if (isSelected) {
            optionClass += ' selected';
        }
        
        return `
            <label class="${optionClass}">
                <input type="radio" name="answer" value="${option}" ${isSelected ? 'checked' : ''} data-index="${idx}">
                <span>${option}</span>
            </label>
        `;
    }).join('');
    
    html = '<div class="answer-options" id="answerOptions">' + html + '</div>';
    
    return html;
}

// Shuffle array
function shuffleArray(arr) {
    const shuffled = [...arr];
    for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
}

// Setup listeners for question
function setupQuestionListeners(questionData) {
    const options = document.querySelectorAll('input[name="answer"]');
    const correctAnswer = questionData.isItem ? questionData.item.answer : questionData.question.answer;
    
    options.forEach(option => {
        option.addEventListener('change', (e) => {
            const selected = e.target.value;
            userAnswers[currentQuestionIndex] = selected;
            
            // Visual feedback
            document.querySelectorAll('.option').forEach(opt => opt.classList.remove('selected', 'correct', 'incorrect'));
            
            options.forEach(opt => {
                const label = opt.closest('.option');
                if (opt.value === correctAnswer) {
                    label.classList.add('correct');
                } else if (opt.checked) {
                    label.classList.add(opt.value === correctAnswer ? 'correct' : 'incorrect');
                }
            });
            
            // Show feedback
            const feedback = document.getElementById('feedback');
            feedback.classList.add('show');
            
            if (selected === correctAnswer) {
                feedback.classList.remove('incorrect');
                feedback.classList.add('correct');
                feedback.innerHTML = `<div>✓ Correct!</div>`;
            } else {
                feedback.classList.remove('correct');
                feedback.classList.add('incorrect');
                feedback.innerHTML = `<div>✗ Incorrect</div><div class="feedback-answer">Correct answer: ${correctAnswer}</div>`;
            }
        });
    });
}

// Update progress bar
function updateProgressBar() {
    const progress = ((currentQuestionIndex + 1) / currentQuestions.length) * 100;
    document.getElementById('progressFill').style.width = progress + '%';
    
    // Update score display
    const correct = userAnswers.filter((ans, idx) => {
        const q = currentQuestions[idx];
        const correctAns = q.isItem ? q.item.answer : q.question.answer;
        return ans === correctAns;
    }).length;
    
    document.getElementById('scoreDisplay').textContent = `Score: ${correct}/${currentQuestions.length}`;
}

// Update navigation buttons
function updateNavButtons() {
    const prevBtn = document.getElementById('prevBtn');
    const nextBtn = document.getElementById('nextBtn');
    const submitBtn = document.getElementById('submitBtn');
    
    prevBtn.disabled = currentQuestionIndex === 0;
    
    if (currentQuestionIndex === currentQuestions.length - 1) {
        nextBtn.style.display = 'none';
        submitBtn.style.display = 'inline-block';
    } else {
        nextBtn.style.display = 'inline-block';
        submitBtn.style.display = 'none';
    }
}

// Navigation
document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('prevBtn').addEventListener('click', () => {
        if (currentQuestionIndex > 0) {
            currentQuestionIndex--;
            renderQuestion();
        }
    });
    
    document.getElementById('nextBtn').addEventListener('click', () => {
        if (currentQuestionIndex < currentQuestions.length - 1) {
            currentQuestionIndex++;
            renderQuestion();
        }
    });
    
    document.getElementById('submitBtn').addEventListener('click', showResults);
    document.getElementById('retryBtn').addEventListener('click', () => startQuiz(quizData.indexOf(currentSection)));
    document.getElementById('homeBtn').addEventListener('click', renderStartScreen);
    
    loadQuizData();
});

// Show results
function showResults() {
    const startScreen = document.getElementById('startScreen');
    const quizMode = document.getElementById('quizMode');
    const resultsScreen = document.getElementById('resultsScreen');
    
    startScreen.style.display = 'none';
    quizMode.style.display = 'none';
    resultsScreen.style.display = 'block';
    
    // Calculate score
    let correct = 0;
    const results = currentQuestions.map((q, idx) => {
        const userAnswer = userAnswers[idx];
        const correctAnswer = q.isItem ? q.item.answer : q.question.answer;
        const isCorrect = userAnswer === correctAnswer;
        
        if (isCorrect) correct++;
        
        let questionText = '';
        if (q.isItem) {
            questionText = getItemKey(q.item, q.type);
        } else {
            questionText = q.question.q || q.question.question || '';
        }
        
        return {
            question: questionText,
            userAnswer: userAnswer || 'Not answered',
            correctAnswer: correctAnswer,
            isCorrect: isCorrect
        };
    });
    
    const percentage = Math.round((correct / currentQuestions.length) * 100);
    
    // Determine message
    let message = '';
    if (percentage === 100) {
        message = '🌟 Perfect score! You mastered this section!';
    } else if (percentage >= 80) {
        message = '🎉 Great job! You have a solid understanding.';
    } else if (percentage >= 60) {
        message = '👍 Good effort! Review the incorrect answers.';
    } else {
        message = '📚 Keep studying! Review this section thoroughly.';
    }
    
    // Render results
    document.getElementById('resultsTitle').textContent = 'Quiz Complete!';
    document.getElementById('resultsScore').innerHTML = 
        `<div>${correct}/${currentQuestions.length}</div><div class="results-percentage">${percentage}%</div><div class="results-message">${message}</div>`;
    
    const resultsList = document.getElementById('resultsList');
    resultsList.innerHTML = results.map(r => `
        <div class="result-item ${r.isCorrect ? 'correct' : 'incorrect'}">
            <div class="result-question">${r.question}</div>
            <div class="result-your-answer ${r.isCorrect ? 'correct' : 'incorrect'}">Your answer: ${r.userAnswer}</div>
            ${!r.isCorrect ? `<div class="result-correct-answer">Correct answer: ${r.correctAnswer}</div>` : ''}
        </div>
    `).join('');
}
