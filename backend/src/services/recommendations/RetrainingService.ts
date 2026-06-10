import {
  ECSClient,
  RunTaskCommand,
  type RunTaskCommandOutput,
} from "@aws-sdk/client-ecs";
import { env } from "../../config/env.js";
import { AppError } from "../../utils/AppError.js";
import { FeatureService } from "./FeatureService.js";

interface EcsSender {
  send(command: RunTaskCommand): Promise<RunTaskCommandOutput>;
}

interface RetrainingConfig {
  cluster?: string;
  taskDefinition?: string;
  containerName?: string;
  subnets: string;
  securityGroups: string;
  assignPublicIp: boolean;
  modelVersion: string;
}

export class RetrainingService {
  public constructor(
    private readonly featureService = new FeatureService(),
    private readonly ecsClient: EcsSender = new ECSClient({ region: env.AWS_REGION }),
    private readonly config: RetrainingConfig = {
      ...(env.ECS_CLUSTER ? { cluster: env.ECS_CLUSTER } : {}),
      ...(env.ECS_TASK_DEFINITION
        ? { taskDefinition: env.ECS_TASK_DEFINITION }
        : {}),
      ...(env.ECS_CONTAINER_NAME ? { containerName: env.ECS_CONTAINER_NAME } : {}),
      subnets: env.ECS_SUBNETS,
      securityGroups: env.ECS_SECURITY_GROUPS,
      assignPublicIp: env.ECS_ASSIGN_PUBLIC_IP,
      modelVersion: env.SAGEMAKER_MODEL_VERSION,
    },
  ) {}

  public async trigger(): Promise<{
    features: { users: number; products: number };
    taskArns: string[];
  }> {
    if (
      !this.config.cluster ||
      !this.config.taskDefinition ||
      !this.config.containerName
    ) {
      throw new AppError(
        503,
        "RETRAINING_NOT_CONFIGURED",
        "ECS retraining configuration is incomplete",
      );
    }
    const features = await this.featureService.refreshAll();
    const subnets = this.list(this.config.subnets);
    if (subnets.length === 0) {
      throw new AppError(
        503,
        "RETRAINING_NOT_CONFIGURED",
        "At least one ECS subnet is required",
      );
    }
    const response = await this.ecsClient.send(
      new RunTaskCommand({
        cluster: this.config.cluster,
        taskDefinition: this.config.taskDefinition,
        launchType: "FARGATE",
        count: 1,
        networkConfiguration: {
          awsvpcConfiguration: {
            subnets,
            securityGroups: this.list(this.config.securityGroups),
            assignPublicIp: this.config.assignPublicIp ? "ENABLED" : "DISABLED",
          },
        },
        overrides: {
          containerOverrides: [
            {
              name: this.config.containerName,
              environment: [
                {
                  name: "MODEL_VERSION",
                  value: this.config.modelVersion,
                },
                {
                  name: "FEATURE_GENERATED_AT",
                  value: new Date().toISOString(),
                },
              ],
            },
          ],
        },
        startedBy: "recommendation-retraining-worker",
      }),
    );
    if (response.failures && response.failures.length > 0) {
      throw new Error(
        `ECS rejected retraining task: ${response.failures
          .map((failure) => failure.reason ?? failure.arn ?? "unknown")
          .join(", ")}`,
      );
    }
    return {
      features,
      taskArns: (response.tasks ?? []).flatMap((task) =>
        task.taskArn ? [task.taskArn] : [],
      ),
    };
  }

  private list(value: string): string[] {
    return value.split(",").map((item) => item.trim()).filter(Boolean);
  }
}
