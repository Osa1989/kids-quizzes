"""Strict Pydantic v2 schemas for KidsLearn Hub levels, questions, profiles, and API responses."""

from __future__ import annotations

from typing import Annotated, Literal, Optional, Union

from pydantic import BaseModel, Field, field_validator, model_validator

CategoryName = Literal["arabic", "german", "math", "toddler"]
CATEGORIES: tuple[CategoryName, ...] = ("arabic", "german", "math", "toddler")


class QuestionBase(BaseModel):
    id: str = Field(..., min_length=1)
    prompt: str = Field(..., min_length=1)
    speak_text: Optional[str] = None
    speak_lang: Optional[str] = None
    audio_file: Optional[str] = None
    hint: Optional[str] = None


class ChoiceOption(BaseModel):
    id: str = Field(..., min_length=1)
    label: str = Field(..., min_length=1)
    visual: Optional[str] = None


class VisualGrid(BaseModel):
    rows: int = Field(..., ge=1, le=12)
    cols: int = Field(..., ge=1, le=12)
    icon: str = Field(..., min_length=1)


class MultipleChoiceQuestion(QuestionBase):
    type: Literal["multiple_choice"]
    visual: Optional[str] = None
    highlight_word: Optional[str] = None
    visual_grid: Optional[VisualGrid] = None
    options: list[ChoiceOption] = Field(..., min_length=2, max_length=4)
    correct_id: str = Field(..., min_length=1)

    @model_validator(mode="after")
    def validate_options_and_answer(self) -> "MultipleChoiceQuestion":
        option_ids = [opt.id for opt in self.options]
        if len(set(option_ids)) != len(option_ids):
            raise ValueError(f"Duplicate option IDs in question '{self.id}'")
        if self.correct_id not in option_ids:
            raise ValueError(
                f"correct_id '{self.correct_id}' not found in options {option_ids}"
            )
        return self


class SortBucket(BaseModel):
    id: str = Field(..., min_length=1)
    label: str = Field(..., min_length=1)
    color: str = Field(..., pattern=r"^#[0-9A-Fa-f]{6}$")


class CategorySortQuestion(QuestionBase):
    type: Literal["category_sort"]
    visual: Optional[str] = None
    display_word: str = Field(..., min_length=1)
    buckets: list[SortBucket] = Field(..., min_length=2, max_length=3)
    correct_bucket: str = Field(..., min_length=1)

    @model_validator(mode="after")
    def validate_buckets_and_answer(self) -> "CategorySortQuestion":
        bucket_ids = [b.id for b in self.buckets]
        if len(set(bucket_ids)) != len(bucket_ids):
            raise ValueError(f"Duplicate bucket IDs in question '{self.id}'")
        if self.correct_bucket not in bucket_ids:
            raise ValueError(
                f"correct_bucket '{self.correct_bucket}' not found in buckets {bucket_ids}"
            )
        return self


class SequenceBuilderQuestion(QuestionBase):
    type: Literal["sequence_builder"]
    visual: Optional[str] = None
    tiles: list[str] = Field(..., min_length=2)
    correct_sequence: list[str] = Field(..., min_length=2)
    display_result: Optional[str] = None

    @model_validator(mode="after")
    def validate_sequence_tiles(self) -> "SequenceBuilderQuestion":
        if sorted(self.tiles) != sorted(self.correct_sequence):
            raise ValueError(
                f"tiles {self.tiles} must be a permutation of correct_sequence {self.correct_sequence}"
            )
        return self


class CountGroup(BaseModel):
    icon: str = Field(..., min_length=1)
    count: int = Field(..., ge=1, le=20)


class VisualCountQuestion(QuestionBase):
    type: Literal["visual_count"]
    visual_groups: list[CountGroup] = Field(..., min_length=1, max_length=2)
    operator: Optional[Literal["+"]] = None
    choices: list[int] = Field(..., min_length=2, max_length=6)
    correct_answer: int = Field(..., ge=1)

    @model_validator(mode="after")
    def validate_count_math(self) -> "VisualCountQuestion":
        if len(set(self.choices)) != len(self.choices):
            raise ValueError(f"Duplicate choices in visual_count question '{self.id}'")
        expected_total = sum(group.count for group in self.visual_groups)
        if self.correct_answer != expected_total:
            raise ValueError(
                f"correct_answer ({self.correct_answer}) != sum of visual_groups ({expected_total})"
            )
        if self.correct_answer not in self.choices:
            raise ValueError(
                f"correct_answer ({self.correct_answer}) not in choices {self.choices}"
            )
        if len(self.visual_groups) == 2 and self.operator is None:
            self.operator = "+"
        return self


class CoinBuilderQuestion(QuestionBase):
    type: Literal["coin_builder"]
    item_name: str = Field(..., min_length=1)
    visual: str = Field(..., min_length=1)
    price_label: str = Field(..., min_length=1)
    target_cents: int = Field(..., ge=5, le=2000)
    available_coins: list[int] = Field(
        default_factory=lambda: [200, 100, 50, 20, 10, 5], min_length=1
    )

    @model_validator(mode="after")
    def validate_coin_reachability(self) -> "CoinBuilderQuestion":
        if any(c <= 0 for c in self.available_coins):
            raise ValueError("All available_coins must be positive integers (cents)")
        reachable = [False] * (self.target_cents + 1)
        reachable[0] = True
        for coin in self.available_coins:
            for amount in range(coin, self.target_cents + 1):
                if reachable[amount - coin]:
                    reachable[amount] = True
        if not reachable[self.target_cents]:
            raise ValueError(
                f"target_cents {self.target_cents} cannot be formed from coins {self.available_coins}"
            )
        return self


class MemoryPair(BaseModel):
    id: str = Field(..., min_length=1)
    left_label: str = Field(..., min_length=1)
    left_lang: str = Field(..., min_length=2)
    right_label: str = Field(..., min_length=1)
    right_lang: str = Field(..., min_length=2)
    visual: str = Field(..., min_length=1)
    left_color: Optional[str] = None
    left_audio_file: Optional[str] = None
    right_audio_file: Optional[str] = None


class MemoryMatchQuestion(QuestionBase):
    type: Literal["memory_match"]
    round_label: Optional[str] = None
    pairs: list[MemoryPair] = Field(..., min_length=2, max_length=12)

    @model_validator(mode="after")
    def validate_pair_ids(self) -> "MemoryMatchQuestion":
        pair_ids = [p.id for p in self.pairs]
        if len(set(pair_ids)) != len(pair_ids):
            raise ValueError(f"Duplicate pair IDs in memory_match question '{self.id}'")
        return self


PuzzleShapeKind = Literal[
    "circle",
    "square",
    "triangle",
    "star",
    "heart",
    "diamond",
    "moon",
    "hexagon",
]


class ShapePuzzlePiece(BaseModel):
    id: str = Field(..., min_length=1)
    label: str = Field(..., min_length=1)
    shape: Optional[PuzzleShapeKind] = None
    visual: Optional[str] = None
    color: str = Field(..., pattern=r"^#[0-9A-Fa-f]{6}$")

    @model_validator(mode="after")
    def validate_visual_or_shape(self) -> "ShapePuzzlePiece":
        if not self.shape and not self.visual:
            raise ValueError(
                f"Piece '{self.id}' must define either 'shape' or 'visual'"
            )
        return self


class ShapePuzzleQuestion(QuestionBase):
    type: Literal["shape_puzzle"]
    theme: Optional[str] = None
    pieces: list[ShapePuzzlePiece] = Field(..., min_length=2, max_length=6)

    @model_validator(mode="after")
    def validate_piece_ids(self) -> "ShapePuzzleQuestion":
        piece_ids = [p.id for p in self.pieces]
        if len(set(piece_ids)) != len(piece_ids):
            raise ValueError(f"Duplicate piece IDs in shape_puzzle question '{self.id}'")
        return self


VehicleTemplate = Literal[
    "car",
    "fire_truck",
    "bus",
    "dump_truck",
    "tractor",
    "police_car",
    "plane",
    "helicopter",
    "rocket",
    "boat",
    "train",
    "jet",
]


class VehiclePart(BaseModel):
    id: str = Field(..., min_length=1)
    slot_id: str = Field(..., min_length=1)
    part_kind: str = Field(..., min_length=1)
    label: str = Field(..., min_length=1)
    color: str = Field(..., pattern=r"^#[0-9A-Fa-f]{6}$")


class VehicleBuilderQuestion(QuestionBase):
    type: Literal["vehicle_builder"]
    vehicle: VehicleTemplate
    vehicle_name: str = Field(..., min_length=1)
    parts: list[VehiclePart] = Field(..., min_length=2, max_length=6)

    @model_validator(mode="after")
    def validate_vehicle_parts(self) -> "VehicleBuilderQuestion":
        part_ids = [p.id for p in self.parts]
        if len(set(part_ids)) != len(part_ids):
            raise ValueError(f"Duplicate part IDs in vehicle_builder question '{self.id}'")
        slot_ids = [p.slot_id for p in self.parts]
        if len(set(slot_ids)) != len(slot_ids):
            raise ValueError(f"Duplicate slot IDs in vehicle_builder question '{self.id}'")
        return self


Question = Annotated[
    Union[
        MultipleChoiceQuestion,
        CategorySortQuestion,
        SequenceBuilderQuestion,
        VisualCountQuestion,
        CoinBuilderQuestion,
        MemoryMatchQuestion,
        ShapePuzzleQuestion,
        VehicleBuilderQuestion,
    ],
    Field(discriminator="type"),
]


class Level(BaseModel):
    id: str = Field(..., min_length=1)
    category: CategoryName
    order: int = Field(..., ge=1)
    title: str = Field(..., min_length=1)
    subtitle: str = Field(..., min_length=1)
    age_range: str = Field(..., min_length=1)
    icon: str = Field(..., min_length=1)
    theme_color: str = Field(..., pattern=r"^#[0-9A-Fa-f]{6}$")
    rtl: bool = False
    questions: list[Question] = Field(..., min_length=1)

    @model_validator(mode="after")
    def validate_unique_question_ids(self) -> "Level":
        q_ids = [q.id for q in self.questions]
        if len(set(q_ids)) != len(q_ids):
            raise ValueError(f"Duplicate question IDs in level '{self.id}'")
        return self


# --- API Models ---


class LevelSummary(BaseModel):
    id: str
    category: CategoryName
    order: int
    title: str
    subtitle: str
    age_range: str
    icon: str
    theme_color: str
    rtl: bool
    question_count: int
    question_types: list[str]
    best_stars: int = 0
    best_score: int = 0
    completed: bool = False


class CategorySummary(BaseModel):
    id: CategoryName
    label: str
    native_label: str
    rtl: bool
    level_count: int
    total_stars_earned: int = 0
    max_stars: int = 0
    levels: list[LevelSummary]


class CategoriesResponse(BaseModel):
    categories: list[CategorySummary]
    total_levels: int


class ProfileCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=30)
    avatar: str = Field(..., min_length=1, max_length=16)

    @field_validator("name")
    @classmethod
    def strip_name(cls, v: str) -> str:
        cleaned = v.strip()
        if not cleaned:
            raise ValueError("Profile name cannot be blank")
        return cleaned


class ProfileUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=30)
    avatar: Optional[str] = Field(default=None, min_length=1, max_length=16)

    @field_validator("name")
    @classmethod
    def strip_name(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return None
        cleaned = v.strip()
        if not cleaned:
            raise ValueError("Profile name cannot be blank")
        return cleaned


class ProfileOut(BaseModel):
    id: int
    name: str
    avatar: str
    created_at: str
    total_stars: int = 0
    completed_levels: int = 0


class ProgressIn(BaseModel):
    profile_id: int = Field(..., ge=1)
    level_id: str = Field(..., min_length=1)
    stars: int = Field(..., ge=0, le=3)
    score: int = Field(..., ge=0)
    total_questions: int = Field(..., ge=1)

    @model_validator(mode="after")
    def validate_score_bounds(self) -> "ProgressIn":
        if self.score > self.total_questions:
            raise ValueError("score cannot exceed total_questions")
        return self


class ProgressOut(BaseModel):
    profile_id: int
    level_id: str
    best_stars: int
    best_score: int
    total_questions: int
    completed_at: str


class ReloadError(BaseModel):
    file: str
    error: str


class ReloadReport(BaseModel):
    reloaded: bool = True
    levels_loaded: int
    by_category: dict[str, int]
    errors: list[ReloadError]


class HealthResponse(BaseModel):
    status: Literal["ok"] = "ok"
    levels_loaded: int
