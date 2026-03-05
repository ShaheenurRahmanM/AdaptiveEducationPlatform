import { callGroq } from './groqAgent';

export interface AssessmentQuestion {
  question: string;
  type: 'mcq' | 'open-ended';
  options?: string[];
  correctAnswer: string;
  explanation: string;
}

export interface AssessmentResult {
  title: string;
  questions: AssessmentQuestion[];
}

/**
 * AssessmentAgent: Generates deep, fair, and interpretable assessments.
 */
export async function generateAssessment(
  topic: string,
  skillLevel: string,
  modelInsights: string
): Promise<AssessmentResult> {
  const prompt = `
    You are an AI Assessment Specialist. Create a high-fidelity assessment for the topic: "${topic}" at a "${skillLevel}" skill level.
    
    Context from Learner Model:
    ${modelInsights}

    Requirements:
    1. **Fairness**: Ensure all questions are culturally neutral and free from demographic bias.
    2. **Interpretability**: For every question, include a detailed explanation of WHY the correct answer is correct.
    3. **Diversity**: Include exactly 8 deep Multiple Choice Questions (mcq) and 2 typing/short-answer (open-ended) conceptual problems.
    4. **Adaptivity**: If the model insights show weakness in a sub-topic, include more questions on that area.

    Output format: JSON only.
    {
      "title": "Assessment for ${topic}",
      "questions": [
        {
          "question": "Your question here...",
          "type": "mcq",
          "options": ["First full option", "Second full option", "Third full option", "Fourth full option"],
          "correctAnswer": "First full option",
          "explanation": "Interpretable explanation here."
        }
      ]
    }
  `;

  try {
    const response = await callGroq(prompt);
    const jsonMatch = response.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error("Could not parse JSON from AI response");

    return JSON.parse(jsonMatch[0]);
  } catch (error) {
    console.error("[AssessmentAgent] Error:", error);
    return {
      title: `Assessment for ${topic}`,
      questions: []
    };
  }
}

/**
 * Evaluates learner answers using a hybrid approach:
 * - MCQs: Exact match
 * - Open-ended: AI-driven conceptual evaluation
 */
export async function evaluateAssessmentAnswers(
  questions: AssessmentQuestion[],
  userAnswers: { questionIndex: number, answer: string }[]
): Promise<{ score: number, basis: string }> {
  const evaluationPrompt = `
    You are an AI Proctor. Evaluate a learner's performance on an assessment.
    
    Questions and Correct Answers:
    ${JSON.stringify(questions, null, 2)}
    
    Learner's Submissions:
    ${JSON.stringify(userAnswers, null, 2)}
    
    Task:
    1. For 'mcq' types, verify if the answer matches exactly.
    2. For 'open-ended' types, evaluate if the learner demonstrates conceptual mastery, even if the phrasing differs.
    3. Calculate a final score (0-100).
    4. Provide a constructive summary of their performance.
    
    Output format: JSON only.
    {
      "score": 85,
      "basis": "Detailed explanation of the marking..."
    }
  `;

  try {
    const response = await callGroq(evaluationPrompt);
    const jsonMatch = response.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error("Could not parse evaluation JSON");
    return JSON.parse(jsonMatch[0]);
  } catch (error) {
    console.error("[AssessmentAgent] Evaluation Error:", error);
    // Fallback logic
    return { score: 0, basis: "Evaluation failed." };
  }
}
