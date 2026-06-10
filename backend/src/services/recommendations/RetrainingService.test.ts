import { RunTaskCommand } from "@aws-sdk/client-ecs";
import { describe, expect, it, vi } from "vitest";
import type { FeatureService } from "./FeatureService.js";
import { RetrainingService } from "./RetrainingService.js";

describe("RetrainingService", () => {
  it("materializes features before launching an ECS Fargate task", async () => {
    const refreshAll = vi.fn().mockResolvedValue({ users: 4, products: 20 });
    const send = vi.fn().mockResolvedValue({
      tasks: [{ taskArn: "arn:aws:ecs:task/123" }],
      failures: [],
    });
    const service = new RetrainingService(
      { refreshAll } as unknown as FeatureService,
      { send },
      {
        cluster: "recommendation-cluster",
        taskDefinition: "recommendation-training:1",
        containerName: "trainer",
        subnets: "subnet-a,subnet-b",
        securityGroups: "sg-1",
        assignPublicIp: false,
        modelVersion: "v3",
      },
    );

    const result = await service.trigger();

    expect(refreshAll).toHaveBeenCalledOnce();
    expect(result.taskArns).toEqual(["arn:aws:ecs:task/123"]);
    const command = send.mock.calls[0]?.[0];
    expect(command).toBeInstanceOf(RunTaskCommand);
    expect(command.input).toMatchObject({
      cluster: "recommendation-cluster",
      taskDefinition: "recommendation-training:1",
      launchType: "FARGATE",
      networkConfiguration: {
        awsvpcConfiguration: {
          subnets: ["subnet-a", "subnet-b"],
          securityGroups: ["sg-1"],
          assignPublicIp: "DISABLED",
        },
      },
    });
  });

  it("treats ECS failures as a failed job", async () => {
    const service = new RetrainingService(
      {
        refreshAll: vi.fn().mockResolvedValue({ users: 0, products: 0 }),
      } as unknown as FeatureService,
      {
        send: vi.fn().mockResolvedValue({
          failures: [{ reason: "RESOURCE:MEMORY" }],
        }),
      },
      {
        cluster: "cluster",
        taskDefinition: "task",
        containerName: "trainer",
        subnets: "subnet-a",
        securityGroups: "",
        assignPublicIp: true,
        modelVersion: "v3",
      },
    );

    await expect(service.trigger()).rejects.toThrow("RESOURCE:MEMORY");
  });
});
