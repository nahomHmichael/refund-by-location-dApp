// SPDX-License-Identifier: MIT
pragma solidity 0.8.39;

/// @notice Local demonstration. Coordinates are reported by the employee and not attested.
contract LocationRefund {
    enum State { None, Active, Eligible, Noncompliant, Paid, Reclaimed }

    struct Grant {
        int32 latitude;
        int32 longitude;
        uint32 radius;
        uint32 duration;
        uint32 maxGap;
        uint256 deadline;
        uint256 reward;
        uint256 firstCheckIn;
        uint256 lastCheckIn;
        State state;
    }

    address payable public immutable employer;
    mapping(address => Grant) public grants;

    error Unauthorized();
    error InvalidTerms();
    error InvalidCoordinates();
    error WrongState();
    error TransferFailed();

    event Registered(address indexed employee, uint256 reward, uint256 deadline);
    event CheckedIn(address indexed employee, State state);
    event Paid(address indexed employee, uint256 reward);
    event Reclaimed(address indexed employee, uint256 reward);

    constructor() {
        employer = payable(msg.sender);
    }

    function register(
        address employee, int32 latitude, int32 longitude, uint32 radius,
        uint32 duration, uint32 maxGap, uint32 checkInWindow
    ) external payable {
        if (msg.sender != employer) revert Unauthorized();
        if (
            employee == address(0) || grants[employee].state != State.None
                || msg.value == 0 || radius == 0 || radius > 1_000_000
                || duration == 0 || maxGap == 0 || maxGap >= duration
                || checkInWindow <= duration
        ) revert InvalidTerms();
        validateCoordinates(latitude, longitude);
        int256 r = int256(uint256(radius));
        if (
            int256(latitude) - r < -90_000_000 || int256(latitude) + r > 90_000_000
                || int256(longitude) - r < -180_000_000 || int256(longitude) + r > 180_000_000
        ) revert InvalidTerms();
        Grant storage grant = grants[employee];
        grant.latitude = latitude;
        grant.longitude = longitude;
        grant.radius = radius;
        grant.duration = duration;
        grant.maxGap = maxGap;
        grant.deadline = block.timestamp + checkInWindow;
        grant.reward = msg.value;
        grant.state = State.Active;
        emit Registered(employee, msg.value, grant.deadline);
    }

    function checkIn(int32 latitude, int32 longitude) external {
        Grant storage grant = grants[msg.sender];
        if (grant.state != State.Active) revert WrongState();
        validateCoordinates(latitude, longitude);
        uint256 nowAt = block.timestamp;
        int256 lat = int256(latitude) - int256(grant.latitude);
        int256 lon = int256(longitude) - int256(grant.longitude);
        int256 radius = int256(uint256(grant.radius));
        if (
            nowAt > grant.deadline || lat * lat + lon * lon > radius * radius
                || (grant.lastCheckIn != 0 && nowAt - grant.lastCheckIn > grant.maxGap)
        ) {
            grant.state = State.Noncompliant;
        } else {
            if (grant.firstCheckIn == 0) grant.firstCheckIn = nowAt;
            grant.lastCheckIn = nowAt;
            if (nowAt - grant.firstCheckIn >= grant.duration) grant.state = State.Eligible;
        }
        emit CheckedIn(msg.sender, grant.state);
    }

    function claim() external {
        Grant storage grant = grants[msg.sender];
        if (grant.state != State.Eligible) revert WrongState();
        uint256 reward = grant.reward;
        grant.state = State.Paid;
        grant.reward = 0;
        sendFunds(payable(msg.sender), reward);
        emit Paid(msg.sender, reward);
    }

    function reclaim(address employee) external {
        if (msg.sender != employer) revert Unauthorized();
        Grant storage grant = grants[employee];
        if (
            grant.state != State.Noncompliant
                && !(grant.state == State.Active && block.timestamp > grant.deadline)
        ) revert WrongState();
        uint256 reward = grant.reward;
        grant.state = State.Reclaimed;
        grant.reward = 0;
        sendFunds(employer, reward);
        emit Reclaimed(employee, reward);
    }

    function validateCoordinates(int32 latitude, int32 longitude) private pure {
        if (
            latitude < -90_000_000 || latitude > 90_000_000
                || longitude < -180_000_000 || longitude > 180_000_000
        ) revert InvalidCoordinates();
    }

    function sendFunds(address payable recipient, uint256 amount) private {
        (bool success,) = recipient.call{value: amount}("");
        if (!success) revert TransferFailed();
    }
}
