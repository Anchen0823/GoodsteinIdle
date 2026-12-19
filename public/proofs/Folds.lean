import Std

/-!
# Goodstein Idle · 第一章

从 4 开始的第一次换底为 3^3 − 1 = 26。
此后所有指数至多为 2，故只需三位，记作 ⟨b, a, c, d⟩。
以下直接给出三种借位规则，证明压缩算法能由这些普通步骤组成。
只使用 Lean 的标准库，不依赖 Mathlib。
-/

namespace Goodstein

structure State where
  b : Nat
  a : Nat
  c : Nat
  d : Nat

def value (s : State) (r : Nat) : Nat := (s.a * r + s.c) * r + s.d

def Valid (s : State) : Prop :=
  3 ≤ s.b ∧ s.a < s.b ∧ s.c < s.b ∧ s.d < s.b

theorem first : 3 ^ 3 - 1 = value ⟨3, 2, 2, 2⟩ 3 := by decide

inductive Step : State → State → Prop where
  | finite (b a c d : Nat) : Step ⟨b,a,c,d+1⟩ ⟨b+1,a,c,d⟩
  | one (b a c : Nat) : Step ⟨b,a,c+1,0⟩ ⟨b+1,a,c,b⟩
  | two (b a : Nat) : Step ⟨b,a+1,0,0⟩ ⟨b+1,a,b,b⟩

theorem sound {x y : State} (h : Step x y) :
    y.b = x.b + 1 ∧ value x y.b = value y y.b + 1 := by
  cases h <;> simp [value, Nat.add_mul, Nat.one_mul, Nat.add_assoc]

theorem preserves {x y : State} (h : Step x y) (ok : Valid x) : Valid y := by
  cases h <;> simp [Valid] at * <;> omega

inductive Path : State → State → Prop where
  | refl (s : State) : Path s s
  | step {s t : State} (h : Step s t) : Path s t
  | join {r s t : State} (left : Path r s) (right : Path s t) : Path r t

inductive Run : Nat → State → State → Prop where
  | nil (x : State) : Run 0 x x
  | cons {x y z : State} {n : Nat} (h : Step x y) (tail : Run n y z) : Run (n+1) x z

theorem append {x y z : State} {m n : Nat}
    (p : Run m x y) (q : Run n y z) : Run (m+n) x z := by
  induction p with
  | nil => simpa using q
  | @cons x t y k h tail ih =>
    rw [show k+1+n = k+n+1 by omega]
    exact .cons h (ih q)

theorem length {x y : State} (p : Path x y) :
    x.b ≤ y.b ∧ Run (y.b-x.b) x y := by
  induction p with
  | refl x => simp; exact .nil _
  | @step x y h =>
    have hb := (sound h).1
    rw [show y.b - x.b = 1 by omega]
    exact ⟨by omega, .cons h (.nil y)⟩
  | @join r s t _ _ ih jh =>
    rw [show t.b - r.b = s.b - r.b + (t.b - s.b) by omega]
    exact ⟨by omega, append ih.2 jh.2⟩

theorem finite (b a c d : Nat) : Path ⟨b,a,c,d⟩ ⟨b+d,a,c,0⟩ := by
  induction d generalizing b with
  | zero => exact .refl _
  | succ d ih =>
    rw [show b + (d + 1) = b + 1 + d by omega]
    exact .join (.step (.finite b a c d)) (ih (b+1))

theorem one (b a c : Nat) : Path ⟨b,a,c+1,0⟩ ⟨b+1+b,a,c,0⟩ :=
  .join (.step (.one b a c)) (finite (b+1) a c b)

theorem iterate (b a c k : Nat) :
    Path ⟨b,a,c+k,0⟩ ⟨(b+1)*2^k-1,a,c,0⟩ := by
  induction k generalizing b with
  | zero => simp; exact .refl _
  | succ k ih =>
    have h : (b+1+b+1)*2^k = (b+1)*2^(k+1) := by
      rw [show b+1+b+1 = (b+1)*2 by omega, Nat.mul_assoc, ← Nat.pow_succ']
    rw [← h]
    exact .join (one b a (c+k)) (ih (b+1+b))

def F₂ (b : Nat) := (b+1)*2^(b+1) - 1

theorem two (b a : Nat) : Path ⟨b,a+1,0,0⟩ ⟨F₂ b,a,0,0⟩ := by
  have h := iterate (b+1+b) a 0 b
  rw [Nat.zero_add, show b+1+b+1 = (b+1)*2 by omega, Nat.mul_assoc, ← Nat.pow_succ'] at h
  exact .join (.step (.two b a)) (.join (finite (b+1) a b b) h)

theorem summit : Path ⟨3,2,2,2⟩ ⟨23,2,0,0⟩ :=
  .join (finite 3 2 2 2) (iterate 5 2 0 2)

theorem symbolic (b x : Nat) (hb : b+1 = 3 * 2^27) (hx : 27 + (b+1) = x) :
    F₂ b = 3 * 2^x - 1 := by
  rw [← hx, Nat.pow_add, ← Nat.mul_assoc, ← hb]
  rfl

theorem closeForm : F₂ 402653183 = 3 * 2^402653211 - 1 :=
  symbolic 402653183 402653211 rfl (by decide)

theorem terminates : Path ⟨3,2,2,2⟩ ⟨3 * 2^402653211 - 1,0,0,0⟩ := by
  have p : Path ⟨23,2,0,0⟩ ⟨402653183,1,0,0⟩ := two 23 1
  have q := two 402653183 0
  rw [closeForm] at q
  exact .join summit (.join p q)

/-- The first change to base 3 is counted separately. -/
def FromFour (steps : Nat) : Prop :=
  ∃ b n : Nat, Run n ⟨3,2,2,2⟩ ⟨b,0,0,0⟩ ∧ n + 1 = steps

theorem count (m : Nat) (p : Path ⟨3,2,2,2⟩ ⟨m-1,0,0,0⟩) : FromFour (m-3) := by
  obtain ⟨h, r⟩ := length p
  change 3 ≤ m - 1 at h
  exact ⟨m-1, (m-1)-3, r, by omega⟩

theorem total : FromFour (3 * 2^402653211 - 3) := by
  have p := terminates
  generalize 3 * 2^402653211 = m at p ⊢
  exact count m p

end Goodstein
