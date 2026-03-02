import { callGroq } from './groqAgent';

export interface LearnerState {
    strengths: string[];
    weaknesses: string[];
    preferences: any;
    conceptualGaps: string;
    learningPace: number;
}

/**
 * LearnerModelAgent: Analyzes user activity and updates the internal model.
 */
export async function analyzeLearnerProgress(
    currentModel: LearnerState,
    newActivity: string,
    quizResults: string
): Promise<LearnerState> {
    const prompt = `
    You are an expert Educational Data Scientist and Cognitive Psychologist. Update a learner's dynamic model based on their recent activity.
    
    Current Learner Model:
    - Strengths: ${JSON.stringify(currentModel.strengths)}
    - Weaknesses: ${JSON.stringify(currentModel.weaknesses)}
    - Detailed Memory of Conceptual Gaps: ${currentModel.conceptualGaps}
    - Learning Pace: ${currentModel.learningPace} (1.0 is standard)

    Recent Activity:
    ${newActivity}

    Quiz Results:
    ${quizResults}

    Task:
    1. Update strengths/weaknesses.
    2. Revise "Conceptual Gaps" by synthesizing new findings with previous memory. Be highly specific about "why" they are struggling.
    3. Adjust Learning Pace (0.7 to 1.5).
    4. Provide a "Fairness Audit": Briefly state if any bias was detected or if the assessment was fair.

    Output format: STRICT JSON only.
    {
      "strengths": ["topic1"],
      "weaknesses": ["topic2"],
      "conceptualGaps": "Evolved memory of gaps...",
      "learningPace": 1.05,
      "fairnessAudit": "Explanation of assessment fairness..."
    }
  `;

    try {
        const response = await callGroq(prompt);
        // Extract JSON from response (sometimes models add markdown backticks)
        const jsonMatch = response.match(/\{[\s\S]*\}/);
        if (!jsonMatch) throw new Error("Could not parse JSON from AI response");

        const parsed = JSON.parse(jsonMatch[0]);
        return {
            strengths: Array.from(new Set([...currentModel.strengths, ...(parsed.strengths || [])])),
            weaknesses: Array.from(new Set([...currentModel.weaknesses, ...(parsed.weaknesses || [])])),
            preferences: {
                ...currentModel.preferences,
                fairnessAudit: parsed.fairnessAudit || "Standard assessment parameters applied."
            },
            conceptualGaps: parsed.conceptualGaps || currentModel.conceptualGaps,
            learningPace: parsed.learningPace || currentModel.learningPace,
        };
    } catch (error) {
        console.error("[LearnerModelAgent] Error:", error);
        return currentModel; // Fallback to current model if AI fails
    }
}
