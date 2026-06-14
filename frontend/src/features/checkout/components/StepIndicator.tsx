import { CheckIcon } from "lucide-react";
import { cn } from "@/utils/cn";

const steps = ["Thông tin", "Báo giá", "Xác nhận"];

export const StepIndicator = ({ currentStep }: { currentStep: number }) => (
  <ol className="grid grid-cols-3 gap-3" aria-label="Tiến trình thanh toán">
    {steps.map((step, index) => (
      <li className="min-w-0" key={step}>
        <div
          className={cn(
            "mb-3 h-1 rounded-full",
            index <= currentStep ? "bg-black" : "bg-zinc-200",
          )}
        />
        <div className="flex items-center gap-2 text-sm">
          <span
            className={cn(
              "grid size-7 shrink-0 place-items-center rounded-full border",
              index < currentStep
                ? "border-black bg-black text-white"
                : index === currentStep
                  ? "border-black"
                  : "border-zinc-300 text-zinc-400",
            )}
          >
            {index < currentStep ? <CheckIcon className="size-4" /> : index + 1}
          </span>
          <span className="truncate">{step}</span>
        </div>
      </li>
    ))}
  </ol>
);
