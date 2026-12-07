import mongoose from "mongoose";
import { getUserReferral, getUserReferralStats } from "../controllers/userController";
import { User } from "../../../models/User";

function responseRecorder() {
  const result: { statusCode: number; body: any } = { statusCode: 200, body: undefined };
  const res: any = {
    status(code: number) { result.statusCode = code; return res; },
    json(body: any) { result.body = body; return res; },
  };
  return { result, res };
}

describe("referral endpoints do not claim unconfigured rewards", () => {
  afterEach(() => jest.restoreAllMocks());

  it("returns the existing code and explicitly marks rewards as unconfigured", async () => {
    const userId = new mongoose.Types.ObjectId().toHexString();
    const user: any = { referralCode: "EXISTING", save: jest.fn() };
    jest.spyOn(User, "findById").mockReturnValue({ select: jest.fn().mockResolvedValue(user) } as any);
    const { result, res } = responseRecorder();

    await getUserReferral({ userId } as any, res);

    expect(result.statusCode).toBe(200);
    expect(result.body).toEqual({ code: "EXISTING", rewardsStatus: "not_configured" });
    expect(user.save).not.toHaveBeenCalled();
  });

  it("creates a stable collision-resistant sharing code without a reward link", async () => {
    const userId = new mongoose.Types.ObjectId().toHexString();
    const user: any = { referralCode: null, save: jest.fn().mockResolvedValue(undefined) };
    jest.spyOn(User, "findById").mockReturnValue({ select: jest.fn().mockResolvedValue(user) } as any);
    const { result, res } = responseRecorder();

    await getUserReferral({ userId } as any, res);

    expect(result.body).toEqual({ code: `VS${userId.toUpperCase()}`, rewardsStatus: "not_configured" });
    expect(user.save).toHaveBeenCalledTimes(1);
  });

  it("does not derive earned/completed rewards from referral counts", async () => {
    const { result, res } = responseRecorder();

    await getUserReferralStats({ userId: new mongoose.Types.ObjectId().toHexString() } as any, res);

    expect(result.statusCode).toBe(200);
    expect(result.body).toEqual({ rewardsStatus: "not_configured" });
    expect(result.body).not.toHaveProperty("totalEarned");
    expect(result.body).not.toHaveProperty("completed");
  });
});
