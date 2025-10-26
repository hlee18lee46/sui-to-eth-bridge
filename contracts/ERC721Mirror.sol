// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title ERC721Mirror
 * @dev A minimal mirror NFT contract that mints when a Sui event is relayed.
 */
import "@openzeppelin/contracts/token/ERC721/extensions/ERC721URIStorage.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

contract ERC721Mirror is ERC721URIStorage, Ownable {
    uint256 public nextTokenId = 1;
    mapping(bytes32 => bool) public processed; // prevent double-mint

    event Minted(address indexed to, uint256 indexed tokenId, string suiNftId);

    constructor() ERC721("Sui-Bridged-NFT", "SUI721") Ownable(msg.sender) {}

    function mintFromSui(
        address to,
        string calldata suiNftId,
        string calldata tokenURI
    ) external onlyOwner returns (uint256) {
        bytes32 hash = keccak256(abi.encodePacked(suiNftId));
        require(!processed[hash], "Already minted");
        processed[hash] = true;

        uint256 tid = nextTokenId++;
        _safeMint(to, tid);
        _setTokenURI(tid, tokenURI);
        emit Minted(to, tid, suiNftId);
        return tid;
    }
}