import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Question } from "../../../src/components/Question";

const defaultProps = {
	questionIndex: 0,
	totalQuestions: 5,
	text: "What is 2+2?",
	options: ["1", "3", "4", "5"],
	timeLimitSec: 20,
	onAnswer: vi.fn(),
	answerResult: null,
	phase: "question" as const,
	scoringRule: "stepped_decay" as const,
};

const streakAnswerResult = {
	correct: true,
	points_awarded: 1500,
	correct_index: 2,
	streak_multiplier: 1.5,
};

const positionAnswerResult = {
	correct: true,
	points_awarded: 750,
	correct_index: 2,
	streak_multiplier: 1.0,
	position: 2,
};

describe("Question", () => {
	it("renders question text and options", () => {
		render(<Question {...defaultProps} />);

		expect(screen.getByText("What is 2+2?")).toBeInTheDocument();
		expect(screen.getByText("Q1/5")).toBeInTheDocument();
		expect(screen.getByText("1")).toBeInTheDocument();
		expect(screen.getByText("3")).toBeInTheDocument();
		expect(screen.getByText("4")).toBeInTheDocument();
		expect(screen.getByText("5")).toBeInTheDocument();
	});

	it("renders option buttons with aria labels", () => {
		render(<Question {...defaultProps} />);

		expect(screen.getByLabelText("Answer option 1: 1")).toBeInTheDocument();
		expect(screen.getByLabelText("Answer option 2: 3")).toBeInTheDocument();
		expect(screen.getByLabelText("Answer option 3: 4")).toBeInTheDocument();
		expect(screen.getByLabelText("Answer option 4: 5")).toBeInTheDocument();
	});

	it("calls onAnswer when option is clicked", () => {
		const onAnswer = vi.fn();
		render(<Question {...defaultProps} onAnswer={onAnswer} />);

		fireEvent.click(screen.getByText("4"));

		expect(onAnswer).toHaveBeenCalledWith(2);
	});

	it("disables options after answering", () => {
		const onAnswer = vi.fn();
		render(<Question {...defaultProps} onAnswer={onAnswer} />);

		fireEvent.click(screen.getByText("4"));
		fireEvent.click(screen.getByText("1"));

		// Should only have been called once
		expect(onAnswer).toHaveBeenCalledTimes(1);
	});

	it("shows correct result feedback", () => {
		render(
			<Question
				{...defaultProps}
				answerResult={{
					correct: true,
					points_awarded: 1000,
					correct_index: 2,
					streak_multiplier: 1.0,
				}}
			/>,
		);

		expect(screen.getByText("Correct!")).toBeInTheDocument();
		expect(screen.getByText("+1000 pts")).toBeInTheDocument();
	});

	it("shows incorrect result feedback", () => {
		render(
			<Question
				{...defaultProps}
				answerResult={{
					correct: false,
					points_awarded: 0,
					correct_index: 2,
					streak_multiplier: 1.0,
				}}
			/>,
		);

		expect(screen.getByText("Incorrect")).toBeInTheDocument();
		expect(screen.getByText("+0 pts")).toBeInTheDocument();
	});

	it("displays the scoring rule name when scoringRule is linear_decay", () => {
		render(<Question {...defaultProps} scoringRule="linear_decay" />);

		expect(screen.getByText("Linear Decay")).toBeInTheDocument();
	});

	it("displays scoring rule name for streak_bonus", () => {
		render(<Question {...defaultProps} scoringRule="streak_bonus" />);

		expect(screen.getByText("Streak Bonus")).toBeInTheDocument();
	});

	it("shows streak multiplier in answer result when scoringRule is streak_bonus", () => {
		render(
			<Question {...defaultProps} scoringRule="streak_bonus" answerResult={streakAnswerResult} />,
		);

		expect(screen.getByText("×1.5 streak")).toBeInTheDocument();
	});

	it("does NOT show streak multiplier when scoringRule is not streak_bonus", () => {
		render(
			<Question
				{...defaultProps}
				scoringRule="fixed_score"
				answerResult={{
					correct: true,
					points_awarded: 1000,
					correct_index: 2,
					streak_multiplier: 1.0,
				}}
			/>,
		);

		expect(screen.queryByText(/×\d/)).not.toBeInTheDocument();
	});

	it("does NOT show streak multiplier on incorrect answer even if streak_multiplier > 1.0", () => {
		render(
			<Question
				{...defaultProps}
				scoringRule="streak_bonus"
				answerResult={{
					correct: false,
					points_awarded: 0,
					correct_index: 2,
					streak_multiplier: 1.5,
				}}
			/>,
		);

		expect(screen.queryByText("×1.5")).not.toBeInTheDocument();
	});

	it("does NOT show streak multiplier at ×1.0 even for streak_bonus (no visual noise on first answer)", () => {
		render(
			<Question
				{...defaultProps}
				scoringRule="streak_bonus"
				answerResult={{
					correct: true,
					points_awarded: 1000,
					correct_index: 2,
					streak_multiplier: 1.0,
				}}
			/>,
		);

		expect(screen.queryByText("×1.0")).not.toBeInTheDocument();
	});

	// ── T010: Position Race label and rank badge ─────────────────────────────

	it("displays 'Position Race' label when scoringRule is position_race", () => {
		render(<Question {...defaultProps} scoringRule="position_race" />);

		expect(screen.getByText("Position Race")).toBeInTheDocument();
	});

	it("shows position rank badge for correct position_race answer", () => {
		render(
			<Question
				{...defaultProps}
				scoringRule="position_race"
				answerResult={positionAnswerResult}
			/>,
		);

		expect(screen.getByText("Correct!")).toBeInTheDocument();
		expect(screen.getByText("2nd place")).toBeInTheDocument();
		expect(screen.getByText("+750 pts")).toBeInTheDocument();
	});

	it("shows '1st place' for position 1", () => {
		render(
			<Question
				{...defaultProps}
				scoringRule="position_race"
				answerResult={{ ...positionAnswerResult, points_awarded: 1000, position: 1 }}
			/>,
		);

		expect(screen.getByText("1st place")).toBeInTheDocument();
	});

	it("shows '3rd place' for position 3", () => {
		render(
			<Question
				{...defaultProps}
				scoringRule="position_race"
				answerResult={{ ...positionAnswerResult, points_awarded: 500, position: 3 }}
			/>,
		);

		expect(screen.getByText("3rd place")).toBeInTheDocument();
	});

	it("does NOT show position rank badge for wrong position_race answer", () => {
		render(
			<Question
				{...defaultProps}
				scoringRule="position_race"
				answerResult={{
					correct: false,
					points_awarded: 0,
					correct_index: 2,
					streak_multiplier: 1.0,
				}}
			/>,
		);

		expect(screen.getByText("Incorrect")).toBeInTheDocument();
		expect(screen.queryByText(/place/)).not.toBeInTheDocument();
	});

	it("does NOT show position rank badge for non-position_race rules", () => {
		render(
			<Question
				{...defaultProps}
				scoringRule="fixed_score"
				answerResult={{
					correct: true,
					points_awarded: 1000,
					correct_index: 2,
					streak_multiplier: 1.0,
					position: 1,
				}}
			/>,
		);

		expect(screen.queryByText(/place/)).not.toBeInTheDocument();
	});

	it("resets selection state when questionIndex changes", () => {
		const onAnswer = vi.fn();
		const { rerender } = render(
			<Question {...defaultProps} questionIndex={0} onAnswer={onAnswer} />,
		);

		// Answer question 0
		fireEvent.click(screen.getByText("4"));
		expect(onAnswer).toHaveBeenCalledTimes(1);

		// Buttons should be disabled after answering
		const buttons = screen.getAllByRole("button");
		for (const btn of buttons) {
			expect(btn).toBeDisabled();
		}

		// Move to question 1 — buttons must be enabled again
		rerender(
			<Question
				{...defaultProps}
				questionIndex={1}
				text="What is 3+3?"
				options={["5", "6", "7", "8"]}
				answerResult={null}
				phase="question"
				onAnswer={onAnswer}
			/>,
		);

		const newButtons = screen.getAllByRole("button");
		for (const btn of newButtons) {
			expect(btn).not.toBeDisabled();
		}

		// Should be able to click an answer on the new question
		fireEvent.click(screen.getByText("6"));
		expect(onAnswer).toHaveBeenCalledTimes(2);
		expect(onAnswer).toHaveBeenLastCalledWith(1);
	});
});
