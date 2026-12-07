import { Cart } from "../../../models/Cart";
import mongoose from "mongoose";
import { ObjectId } from "mongodb";

export interface ICartRepository {
  findByUserId(userId: string): Promise<any>;
  create(userId: string): Promise<any>;
  save(cart: any): Promise<any>;
  updateOne(userId: string, updateData: any): Promise<any>;
  findByUserIdWithPopulate(userId: string): Promise<any>;
  atomicAddToCart(userId: string, productId: string, name: string, price: number, image: string, quantity: number, availableStock?: number): Promise<any>;
  atomicUpdateCartItem(userId: string, productId: string, quantity: number): Promise<any>;
  atomicRemoveFromCart(userId: string, productId: string): Promise<any>;
  atomicClearCart(userId: string): Promise<any>;
}

export class CartRepository implements ICartRepository {
  async findByUserId(userId: string): Promise<any> {
    return await Cart.findOne({ userId });
  }

  async findByUserIdWithPopulate(userId: string): Promise<any> {
    return await Cart.findOne({ userId }).populate("items.productId");
  }

  async create(userId: string): Promise<any> {
    const cart = new Cart({
      userId,
      items: [],
      total: 0,
      itemCount: 0,
    });
    return await cart.save();
  }

  async save(cart: any): Promise<any> {
    return await cart.save();
  }

  async updateOne(userId: string, updateData: any): Promise<any> {
    return await Cart.findOneAndUpdate(
      { userId },
      updateData,
      { new: true }
    );
  }

  async atomicAddToCart(userId: string, productId: string, name: string, price: number, image: string, quantity: number, availableStock?: number): Promise<any> {
    // Convert productId to ObjectId for consistent comparison
    const productObjectId = new ObjectId(productId);

    // Cart quantities are advisory and do not reserve inventory. This guard
    // prevents concurrent adds to the same user's cart from exceeding the
    // availability snapshot checked by CartService. Order creation remains the
    // authoritative inventory reservation boundary.
    const enforceAvailability = Number.isFinite(availableStock);
    if (enforceAvailability && (availableStock as number) < quantity) return null;
    const filter: any = { userId };
    if (enforceAvailability) {
      const matchingItems = {
        $filter: {
          input: { $ifNull: ["$items", []] },
          as: "item",
          cond: { $eq: ["$$item.productId", productObjectId] },
        },
      };
      filter.$expr = {
        $lte: [
          {
            $add: [
              { $sum: { $map: { input: matchingItems, as: "item", in: "$$item.quantity" } } },
              quantity,
            ],
          },
          availableStock,
        ],
      };
    }
    const pipeline = [
        {
          $set: {
            items: {
              $cond: {
                // Check if product already exists in items array (ObjectId comparison)
                if: {
                  $gt: [
                    {
                      $size: {
                        $filter: {
                          input: { $ifNull: ['$items', []] },
                          as: 'item',
                          cond: { $eq: ['$$item.productId', productObjectId] }
                        }
                      }
                    },
                    0
                  ]
                },
                then: {
                  $map: {
                    input: '$items',
                    as: 'item',
                    in: {
                      $cond: {
                        if: { $eq: ['$$item.productId', productObjectId] },
                        then: {
                          $mergeObjects: [
                            '$$item',
                            {
                              name,
                              price,
                              image,
                              quantity: { $add: ['$$item.quantity', quantity] },
                            }
                          ]
                        },
                        else: '$$item'
                      }
                    }
                  }
                },
                else: {
                  $concatArrays: [
                    { $ifNull: ['$items', []] },
                    [{
                      productId: productObjectId,
                      name,
                      price,
                      image,
                      quantity
                    }]
                  ]
                }
              }
            }
          }
        },
        {
          $set: {
            total: {
              $sum: {
                $map: {
                  input: { $ifNull: ['$items', []] },
                  as: 'item',
                  in: { $multiply: ['$$item.price', '$$item.quantity'] },
                },
              },
            },
            itemCount: {
              $sum: {
                $map: {
                  input: { $ifNull: ['$items', []] },
                  as: 'item',
                  in: '$$item.quantity',
                },
              },
            },
          }
        }
      ];

    if (enforceAvailability) {
      // MongoDB disallows $expr in an upsert predicate. Ensure the per-user
      // document exists first, then perform the guarded non-upsert mutation.
      try {
        await Cart.findOneAndUpdate(
          { userId },
          { $setOnInsert: { items: [], total: 0, itemCount: 0 } },
          { new: true, upsert: true },
        );
      } catch (error: any) {
        // Two simultaneous first adds can race while creating the empty cart.
        // The unique userId index elects one creator; both then run the same
        // conditional update against the resulting cart.
        if (error?.code !== 11000 && error?.code !== 11001) throw error;
        const winner = await Cart.findOne({ userId });
        if (!winner) throw error;
      }
      return await Cart.findOneAndUpdate(filter, pipeline, { new: true, upsert: false });
    }

    try {
      return await Cart.findOneAndUpdate(filter, pipeline, { new: true, upsert: true });
    } catch (error: any) {
      // Concurrent first adds can both observe a missing cart. The unique
      // userId index lets only one upsert win; apply the losing add to it.
      if (error?.code !== 11000 && error?.code !== 11001) throw error;
      return await Cart.findOneAndUpdate(filter, pipeline, { new: true, upsert: false });
    }
  }

  async atomicUpdateCartItem(userId: string, productId: string, quantity: number): Promise<any> {
    // Convert productId to ObjectId for consistent comparison
    const productObjectId = new ObjectId(productId);
    
    if (quantity <= 0) {
      // Remove item when quantity is zero or negative
      return await Cart.findOneAndUpdate(
        { userId },
        [
          {
            $set: {
              items: {
                $filter: {
                  input: { $ifNull: ['$items', []] },
                  as: 'item',
                  cond: { $ne: ['$$item.productId', productObjectId] },
                },
              },
            },
          },
          {
            $set: {
              total: {
                $sum: {
                  $map: {
                    input: { $ifNull: ['$items', []] },
                    as: 'item',
                    in: { $multiply: ['$$item.price', '$$item.quantity'] },
                  },
                },
              },
              itemCount: {
                $sum: {
                  $map: {
                    input: { $ifNull: ['$items', []] },
                    as: 'item',
                    in: '$$item.quantity',
                  },
                },
              },
            },
          },
        ],
        { new: true }
      );
    }

    // Update quantity for an existing item using an aggregation pipeline
    return await Cart.findOneAndUpdate(
      { userId, "items.productId": productObjectId },
      [
        {
          $set: {
            items: {
              $map: {
                input: { $ifNull: ['$items', []] },
                as: 'item',
                in: {
                  $cond: {
                    if: { $eq: ['$$item.productId', productObjectId] },
                    then: {
                      $mergeObjects: ['$$item', { quantity }],
                    },
                    else: '$$item',
                  },
                },
              },
            },
          },
        },
        {
          $set: {
            total: {
              $sum: {
                $map: {
                  input: { $ifNull: ['$items', []] },
                  as: 'item',
                  in: { $multiply: ['$$item.price', '$$item.quantity'] },
                },
              },
            },
            itemCount: {
              $sum: {
                $map: {
                  input: { $ifNull: ['$items', []] },
                  as: 'item',
                  in: '$$item.quantity',
                },
              },
            },
          },
        },
      ],
      { new: true }
    );
  }

  async atomicRemoveFromCart(userId: string, productId: string): Promise<any> {
    // Convert productId to ObjectId for consistent comparison
    const productObjectId = new ObjectId(productId);
    
    return await Cart.findOneAndUpdate(
      { userId },
      [
        {
          $set: {
            items: {
              $filter: {
                input: { $ifNull: ['$items', []] },
                as: 'item',
                cond: { $ne: ['$$item.productId', productObjectId] }
              }
            }
          }
        },
        {
          $set: {
            total: {
              $sum: {
                $map: {
                  input: { $ifNull: ['$items', []] },
                  as: 'item',
                  in: { $multiply: ['$$item.price', '$$item.quantity'] }
                }
              }
            },
            itemCount: {
              $sum: {
                $map: {
                  input: { $ifNull: ['$items', []] },
                  as: 'item',
                  in: '$$item.quantity'
                }
              }
            }
          }
        }
      ],
      { new: true }
    );
  }

  async atomicClearCart(userId: string): Promise<any> {
    return await Cart.findOneAndUpdate(
      { userId },
      {
        $set: {
          items: [],
          total: 0,
          itemCount: 0
        }
      },
      { new: true }
    );
  }

  /**
   * ADMIN ONLY: Cleanup duplicate product items in a cart
   * 
   * This helper merges duplicate product entries that may have been created
   * due to the productId type mismatch bug. It should be run manually
   * by an admin to clean up corrupted carts.
   * 
   * WARNING: This is a one-time cleanup utility and should NOT be called
   * during normal cart operations. It modifies cart data directly.
   * 
   * @param userId - User ID whose cart needs cleanup
   * @returns Promise<any> - Updated cart with merged items
   */
  async cleanupDuplicateItems(userId: string): Promise<any> {
    return await Cart.findOneAndUpdate(
      { userId },
      [
        {
          $set: {
            items: {
              $reduce: {
                input: { $ifNull: ['$items', []] },
                initialValue: [],
                in: {
                  $let: {
                    vars: {
                      existingItem: {
                        $first: {
                          $filter: {
                            input: '$$value',
                            as: 'existing',
                            cond: { $eq: ['$$existing.productId', '$$this.productId'] }
                          }
                        }
                      }
                    },
                    in: {
                      $cond: {
                        if: { $ne: ['$$existingItem', null] },
                        then: {
                          $map: {
                            input: '$$value',
                            as: 'item',
                            in: {
                              $cond: {
                                if: { $eq: ['$$item.productId', '$$this.productId'] },
                                then: {
                                  $mergeObjects: [
                                    '$$item',
                                    {
                                      quantity: {
                                        $add: ['$$item.quantity', '$$this.quantity']
                                      }
                                    }
                                  ]
                                },
                                else: '$$item'
                              }
                            }
                          }
                        },
                        else: { $concatArrays: ['$$value', ['$$this']] }
                      }
                    }
                  }
                }
              }
            }
          }
        },
        {
          $set: {
            total: {
              $sum: {
                $map: {
                  input: { $ifNull: ['$items', []] },
                  as: 'item',
                  in: { $multiply: ['$$item.price', '$$item.quantity'] }
                }
              }
            },
            itemCount: {
              $sum: {
                $map: {
                  input: { $ifNull: ['$items', []] },
                  as: 'item',
                  in: '$$item.quantity'
                }
              }
            }
          }
        }
      ],
      { new: true }
    );
  }
}
