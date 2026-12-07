import { getUserReferral, getUserReferralStats } from "../userController";
import { User } from "../../../../models/User";

jest.mock("../../../../models/User", () => ({ User: { findById: jest.fn() } }));
jest.mock("../../../../utils/logger", () => ({ logger: { error: jest.fn(), info: jest.fn(), warn: jest.fn() } }));
jest.mock("../../../user/services/UserProfileService", () => ({ UserProfileService: jest.fn() }));
jest.mock("../../../user/services/UserAddressService", () => ({ UserAddressService: jest.fn() }));
jest.mock("../../../user/services/UserAccountService", () => ({ UserAccountService: jest.fn() }));
jest.mock("../../services/accountDeletionService", () => ({ deleteAccountAcrossStores: jest.fn() }));

const mockedFindById = User.findById as jest.Mock;

function responseMock() {
  const res: any = { status: jest.fn(), json: jest.fn() };
  res.status.mockReturnValue(res);
  return res;
}

describe("referral code and rewards contract", () => {
  beforeEach(() => jest.clearAllMocks());

  it("creates and persists one stable user-scoped code without reward claims", async () => {
    const user = { referralCode: "", save: jest.fn().mockResolvedValue(undefined) };
    mockedFindById.mockReturnValue({ select: jest.fn().mockResolvedValue(user) });
    const req: any = { userId: "64a123456789abcdef012345" };
    const res = responseMock();

    await getUserReferral(req, res);

    expect(res.json).toHaveBeenCalledWith({
      code: "VS64A123456789ABCDEF012345",
      rewardsStatus: "not_configured",
    });
    expect(user.referralCode).toBe("VS64A123456789ABCDEF012345");
    expect(user.save).toHaveBeenCalledTimes(1);
    expect(JSON.stringify(res.json.mock.calls[0][0])).not.toMatch(/earned|rewardAmount|totalEarned/i);
  });

  it("returns the stored code unchanged on later requests", async () => {
    const user = { referralCode: "ALREADY-ASSIGNED", save: jest.fn() };
    mockedFindById.mockReturnValue({ select: jest.fn().mockResolvedValue(user) });
    const res = responseMock();

    await getUserReferral({ userId: "64a123456789abcdef012345" } as any, res);

    expect(res.json).toHaveBeenCalledWith({ code: "ALREADY-ASSIGNED", rewardsStatus: "not_configured" });
    expect(user.save).not.toHaveBeenCalled();
  });

  it("does not expose fabricated referral counts or monetary totals", async () => {
    const res = responseMock();
    await getUserReferralStats({ userId: "64a123456789abcdef012345" } as any, res);

    expect(res.json).toHaveBeenCalledWith({ rewardsStatus: "not_configured" });
    expect(JSON.stringify(res.json.mock.calls[0][0])).not.toMatch(/totalReferrals|totalEarned|pending|completed|amount/i);
  });

  it("rejects unauthenticated code and stats reads", async () => {
    const codeRes = responseMock();
    const statsRes = responseMock();
    await getUserReferral({} as any, codeRes);
    await getUserReferralStats({} as any, statsRes);

    expect(codeRes.status).toHaveBeenCalledWith(401);
    expect(statsRes.status).toHaveBeenCalledWith(401);
    expect(mockedFindById).not.toHaveBeenCalled();
  });
});
