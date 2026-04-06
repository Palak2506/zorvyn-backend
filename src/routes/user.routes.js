const router = require("express").Router();
const { authenticate, authorize } = require("../middleware/auth.middleware");
const {
  getAllUsers, getUserById, updateUserRole, updateUserStatus, deleteUser,
} = require("../controllers/user.controller");

// Every route here requires login AND admin role
router.use(authenticate, authorize("admin"));

router.get("/", getAllUsers);
router.get("/:id", getUserById);
router.patch("/:id/role", updateUserRole);
router.patch("/:id/status", updateUserStatus);
router.delete("/:id", deleteUser);

module.exports = router;