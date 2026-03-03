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
    3. **Diversity**: Include 5 deep Multiple Choice Questions and 2 short-answer (open-ended) conceptual problems.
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
