import { useState, useEffect, useCallback } from "react"
import {questions} from "./data"
import './App.css'

const WRONG_ANSWERS_KEY = 'quiz_app_wrong_answers';
const MASTERED_KEY = 'quiz_app_mastered_questions';

function App() {
  const [currentQuestion, setCurrentQuestion] = useState(questions[0]);
  const [selectedOption, setSelectedOption] = useState(null);
  const [finished, setFinished] = useState(false);
  const [score, setScore] = useState(0);
  const [wrongAnswers, setWrongAnswers] = useState([]);
  const [masteredQuestions, setMasteredQuestions] = useState([]);
  const [currentPage, setCurrentPage] = useState('quiz');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [showMastered, setShowMastered] = useState(false);

  useEffect(() => {
    const savedWrongAnswers = localStorage.getItem(WRONG_ANSWERS_KEY);
    const savedMastered = localStorage.getItem(MASTERED_KEY);
    
    if (savedWrongAnswers) {
      setWrongAnswers(JSON.parse(savedWrongAnswers));
    }
    if (savedMastered) {
      setMasteredQuestions(JSON.parse(savedMastered));
    }
  }, []);

  useEffect(() => {
    localStorage.setItem(WRONG_ANSWERS_KEY, JSON.stringify(wrongAnswers));
  }, [wrongAnswers]);

  useEffect(() => {
    localStorage.setItem(MASTERED_KEY, JSON.stringify(masteredQuestions));
  }, [masteredQuestions]);

  const saveWrongAnswer = useCallback((question, userSelectedOption) => {
    const wrongAnswer = {
      questionId: question.id,
      question: question.question,
      category: question.category,
      options: question.options,
      correctAnswerId: question.answerId,
      userSelectedId: userSelectedOption.id,
      userSelectedText: userSelectedOption.text,
      savedAt: Date.now()
    };

    setWrongAnswers(prevWrongAnswers => {
      const existingIndex = prevWrongAnswers.findIndex(wa => wa.questionId === question.id);
      if (existingIndex >= 0) {
        const updated = [...prevWrongAnswers];
        updated[existingIndex] = wrongAnswer;
        return updated;
      } else {
        return [...prevWrongAnswers, wrongAnswer];
      }
    });
    
    setMasteredQuestions(prevMasteredQuestions => {
      if (prevMasteredQuestions.includes(question.id)) {
        return prevMasteredQuestions.filter(id => id !== question.id);
      }
      return prevMasteredQuestions;
    });
  }, []);

  function handleOptionClick(optionPressed){
    if(selectedOption) return;

    if(optionPressed.id === currentQuestion.answerId){
      setScore(score  + 1)
    } else {
      saveWrongAnswer(currentQuestion, optionPressed);
    }
    setSelectedOption(optionPressed);
  }

  function handleNextButton(){
    if(!selectedOption) return;

    if(currentQuestion.id === questions[questions.length -1 ].id){
      setFinished(true);
    }else{
      const indexOfCurrentQuestion = questions.findIndex((question)=>{
        return currentQuestion.id === question.id;
      })
      setCurrentQuestion(questions[indexOfCurrentQuestion+1]);
      setSelectedOption(null);
    }
  }

  function retryClick(){
    setCurrentQuestion(questions[0]);
    setFinished(false);
    setScore(0);
    setSelectedOption(null);
  }

  function toggleMastered(questionId) {
    if (masteredQuestions.includes(questionId)) {
      setMasteredQuestions(masteredQuestions.filter(id => id !== questionId));
    } else {
      setMasteredQuestions([...masteredQuestions, questionId]);
    }
  }

  function removeFromWrongBook(questionId) {
    setWrongAnswers(wrongAnswers.filter(wa => wa.questionId !== questionId));
  }

  const getCategories = () => {
    const categories = [...new Set(wrongAnswers.map(wa => wa.category))];
    return ['all', ...categories];
  };

  const getFilteredWrongAnswers = () => {
    let filtered = wrongAnswers;
    
    if (selectedCategory !== 'all') {
      filtered = filtered.filter(wa => wa.category === selectedCategory);
    }
    
    if (!showMastered) {
      filtered = filtered.filter(wa => !masteredQuestions.includes(wa.questionId));
    }
    
    return filtered;
  };

  const filteredWrongAnswers = getFilteredWrongAnswers();
  const categories = getCategories();

  const renderQuizPage = () => (
    <div className="quiz">
      {finished ? (
        <div className="end-screen">
          <p className="finished">Finished!</p>
          <p>Your Score is : {100 * (score / questions.length)}%</p>
          <button
            onClick={retryClick}
            className = "retry-btn"
          >
            Retry..
          </button>
        </div>
      ):(
        <>
          <div className="info">
            <p className="question-counter">
              Question No. {currentQuestion.id}
              <span className="total">/{questions.length}</span>
            </p>
            <p className="category-badge">{currentQuestion.category}</p>
            <p className="question">
              {currentQuestion.question}
            </p>
          </div>
          <div className="options">
            {currentQuestion.options.map(
              (option,index)=>(
                <button 
                  onClick={() => handleOptionClick(option)}
                  disabled= {selectedOption !== null}
                  className={`option ${
                    option.id === selectedOption?.id ? 
                    selectedOption?.id === currentQuestion.answerId ? 
                    "correct": "incorrect"
                    : ""
                  } ${option.id === currentQuestion.answerId && selectedOption !== null ?
                     "right-answer" : ""
                    }`
                  }
                  key={index}
                >
                  {option.id}. {option.text}
                </button>
              )
              )}
              <button
                onClick={handleNextButton}
                className="next"
                disabled={!selectedOption}
              >
                {currentQuestion.id === questions[questions.length -1].id ? "Finish" : "Next"} 
              </button>
          </div>
        </>
      )}
    </div>
  );

  const renderWrongBookPage = () => (
    <div className="wrong-book">
      <div className="wrong-book-header">
        <h2 className="page-title">错题本</h2>
        <p className="wrong-count">
          共 {filteredWrongAnswers.length} 道错题
          {showMastered && ` (含已掌握)`}
        </p>
      </div>
      
      <div className="wrong-book-filters">
        <div className="filter-group">
          <label>分类筛选:</label>
          <select 
            value={selectedCategory} 
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="filter-select"
          >
            {categories.map(cat => (
              <option key={cat} value={cat}>
                {cat === 'all' ? '全部' : cat}
              </option>
            ))}
          </select>
        </div>
        
        <label className="checkbox-label">
          <input 
            type="checkbox" 
            checked={showMastered}
            onChange={(e) => setShowMastered(e.target.checked)}
          />
          显示已掌握的题目
        </label>
      </div>

      {filteredWrongAnswers.length === 0 ? (
        <div className="empty-state">
          <p className="empty-message">
            {wrongAnswers.length === 0 
              ? "太棒了！还没有错题记录。" 
              : showMastered 
                ? "没有找到匹配的错题。" 
                : "当前分类下没有未掌握的错题。"}
          </p>
        </div>
      ) : (
        <div className="wrong-answers-list">
          {filteredWrongAnswers.map((wrongAnswer, index) => {
            const isMastered = masteredQuestions.includes(wrongAnswer.questionId);
            return (
              <div 
                key={wrongAnswer.questionId} 
                className={`wrong-answer-card ${isMastered ? 'mastered' : ''}`}
              >
                <div className="card-header">
                  <span className="card-category">{wrongAnswer.category}</span>
                  {isMastered && <span className="mastered-badge">已掌握</span>}
                </div>
                
                <div className="card-question">
                  <span className="question-number">{index + 1}.</span>
                  <p>{wrongAnswer.question}</p>
                </div>

                <div className="card-options">
                  {wrongAnswer.options.map((option, optIndex) => {
                    let optionClass = '';
                    if (option.id === wrongAnswer.correctAnswerId) {
                      optionClass = 'correct-answer';
                    }
                    if (option.id === wrongAnswer.userSelectedId && 
                        option.id !== wrongAnswer.correctAnswerId) {
                      optionClass = 'user-wrong-answer';
                    }
                    return (
                      <div key={optIndex} className={`card-option ${optionClass}`}>
                        <span className="option-id">{option.id}.</span>
                        <span>{option.text}</span>
                        {option.id === wrongAnswer.correctAnswerId && (
                          <span className="answer-label correct-label">正确答案</span>
                        )}
                        {option.id === wrongAnswer.userSelectedId && 
                         option.id !== wrongAnswer.correctAnswerId && (
                          <span className="answer-label wrong-label">你的选择</span>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="card-actions">
                  <button
                    onClick={() => toggleMastered(wrongAnswer.questionId)}
                    className={`action-btn ${isMastered ? 'unmaster-btn' : 'master-btn'}`}
                  >
                    {isMastered ? '取消掌握' : '标记已掌握'}
                  </button>
                  <button
                    onClick={() => removeFromWrongBook(wrongAnswer.questionId)}
                    className="action-btn delete-btn"
                  >
                    删除
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );

  return (
    <div className="App">
      <nav className="nav-bar">
        <button
          onClick={() => setCurrentPage('quiz')}
          className={`nav-btn ${currentPage === 'quiz' ? 'active' : ''}`}
        >
          开始答题
        </button>
        <button
          onClick={() => setCurrentPage('wrongBook')}
          className={`nav-btn ${currentPage === 'wrongBook' ? 'active' : ''}`}
        >
          错题本 
          <span className="badge">
            {wrongAnswers.filter(wa => !masteredQuestions.includes(wa.questionId)).length}
          </span>
        </button>
      </nav>
      
      {currentPage === 'quiz' ? renderQuizPage() : renderWrongBookPage()}
    </div>
  )
}

export default App
