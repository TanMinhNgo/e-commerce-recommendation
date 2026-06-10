import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"
import { Button } from "@/components/ui/button"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"

describe("shadcn component foundation", () => {
  it("renders an accessible labeled field with validation feedback", () => {
    render(
      <Field data-invalid="true">
        <FieldLabel htmlFor="email">Email</FieldLabel>
        <Input aria-invalid="true" id="email" />
        <FieldDescription>Enter a valid email address.</FieldDescription>
        <FieldError errors={[{ message: "Email is required." }]} />
        <Button type="submit">Submit</Button>
      </Field>,
    )

    expect(screen.getByLabelText("Email")).toBeInTheDocument()
    expect(screen.getByRole("alert")).toHaveTextContent("Email is required.")
    expect(screen.getByRole("button", { name: "Submit" })).toBeInTheDocument()
  })
})
