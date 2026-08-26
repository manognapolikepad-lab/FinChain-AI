// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract ReportRegistry {

    struct Report {
        bytes32 reportHash;
        uint256 timestamp;
        address walletAddress;
    }

    mapping(bytes32 => Report) private reports;

    event ReportStored(
        bytes32 indexed reportHash,
        uint256 timestamp,
        address indexed walletAddress
    );

    function storeReport(bytes32 _reportHash) external {
        require(_reportHash != bytes32(0), "Invalid report hash");
        require(reports[_reportHash].timestamp == 0, "Report already exists");

        reports[_reportHash] = Report({
            reportHash: _reportHash,
            timestamp: block.timestamp,
            walletAddress: msg.sender
        });

        emit ReportStored(
            _reportHash,
            block.timestamp,
            msg.sender
        );
    }

    function verifyReport(bytes32 _reportHash)
        external
        view
        returns (
            bool exists,
            uint256 timestamp,
            address walletAddress
        )
    {
        Report memory report = reports[_reportHash];

        if (report.timestamp == 0) {
            return (false, 0, address(0));
        }

        return (
            true,
            report.timestamp,
            report.walletAddress
        );
    }
}