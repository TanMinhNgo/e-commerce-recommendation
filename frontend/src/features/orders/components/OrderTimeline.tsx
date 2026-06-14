import { CheckIcon } from "lucide-react";
import type { Order } from "@/features/orders/types";
import {
  getOrderStatusContent,
  orderStatusStages,
} from "@/features/orders/utils/orderStatus";
import { cn } from "@/utils/cn";

export const OrderTimeline = ({ order }: { order: Order }) => {
  const currentIndex = orderStatusStages.indexOf(order.status);
  const exceptional = currentIndex === -1;

  return (
    <section>
      <h2 className="font-heading text-xl font-medium">Tiến trình đơn hàng</h2>
      {exceptional ? (
        <div className="mt-5 rounded-xl bg-amber-50 p-5">
          <p className="font-medium">{getOrderStatusContent(order.status).label}</p>
          <p className="mt-1 text-sm text-amber-900">
            {getOrderStatusContent(order.status).description}
          </p>
        </div>
      ) : (
        <ol className="mt-6 space-y-0">
          {orderStatusStages.map((status, index) => {
            const complete = index <= currentIndex;
            return (
              <li className="relative flex gap-4 pb-7 last:pb-0" key={status}>
                {index < orderStatusStages.length - 1 ? (
                  <span
                    className={cn(
                      "absolute top-8 left-[15px] h-[calc(100%-2rem)] w-px",
                      index < currentIndex ? "bg-black" : "bg-zinc-200",
                    )}
                  />
                ) : null}
                <span
                  className={cn(
                    "relative z-10 grid size-8 shrink-0 place-items-center rounded-full border bg-white",
                    complete ? "border-black bg-black text-white" : "border-zinc-300",
                  )}
                >
                  {complete ? <CheckIcon className="size-4" /> : null}
                </span>
                <div>
                  <p className={cn("font-medium", !complete && "text-zinc-400")}>
                    {getOrderStatusContent(status).label}
                  </p>
                  <p className="mt-1 text-sm text-zinc-500">
                    {getOrderStatusContent(status).description}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
};
